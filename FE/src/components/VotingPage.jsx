import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardMedia,
  Chip,
  Container,
  Grid2 as Grid,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import HowToVoteOutlinedIcon from '@mui/icons-material/HowToVoteOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useLanguage } from '../i18n/LanguageContext';
import { votingApi } from '../api/voting';

const RANK_COLORS = {
  1: { bg: '#facc15', color: '#0f172a' },
  2: { bg: '#e2e8f0', color: '#0f172a' },
  3: { bg: '#fb923c', color: '#0f172a' },
};

export default function VotingPage({ searchQuery, onNotify }) {
  const { t } = useLanguage();
  const [campaign, setCampaign] = useState(null);
  const [nominees, setNominees] = useState([]);
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [votedIds, setVotedIds] = useState([]);
  const [votingLoadingId, setVotingLoadingId] = useState(null);

  useEffect(() => {
    loadCampaign();
  }, []);

  const loadCampaign = async () => {
    try {
      const res = await votingApi.getActiveCampaign();
      setCampaign(res.campaign);
      setNominees(res.nominees || []);
    } catch (err) {
      console.error('Failed to load voting campaign:', err);
    }
  };

  const handleVote = async (nomineeId) => {
    try {
      setVotingLoadingId(nomineeId);
      const res = await votingApi.vote(nomineeId);
      setNominees((curr) =>
        curr.map((n) =>
          n.id === nomineeId ? { ...n, voteCount: res.newVoteCount, remainingQuota: res.remainingQuota } : n
        )
      );
      setVotedIds((curr) => [...curr, nomineeId]);
      if (onNotify) onNotify('Bình chọn thành công!');
    } catch (err) {
      if (onNotify) onNotify(err.message || 'Vui lòng đăng nhập để bình chọn.');
    } finally {
      setVotingLoadingId(null);
    }
  };

  const categories = [
    { key: 'ALL', label: t.votingAllCategories || 'Tất cả' },
    { key: 'ARTIST', label: t.votingCatArtist || 'Nghệ sĩ' },
    { key: 'CONCERT', label: t.votingCatConcert || 'Concert' },
    { key: 'STAGE', label: t.votingCatStage || 'Sân khấu' },
  ];

  const filtered = nominees.filter((n) => {
    const matchCat = selectedCat === 'ALL' || n.category === selectedCat;
    const matchSearch = !searchQuery || n.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const maxVotes = Math.max(...nominees.map((n) => n.voteCount), 1);
  const remainingQuota = nominees[0]?.remainingQuota ?? 5;

  return (
    <Box sx={{ py: 4, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Container maxWidth="lg">
        {/* Header Banner - Unslop: clean neutral surface with subtle border, no gradient */}
        <Box
          sx={{
            p: { xs: 3, md: 5 },
            mb: 4,
            borderRadius: '16px',
            bgcolor: '#ffffff',
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'center' },
            gap: 3,
          }}
        >
          <Box>
            <Chip
              icon={<EmojiEventsOutlinedIcon />}
              label="TicketFlow Annual Awards 2027"
              sx={{ bgcolor: '#f1f5f9', color: '#0f172a', mb: 2, fontWeight: 700, borderRadius: '8px' }}
            />
            <Typography variant="h4" fontWeight={800} color="#0f172a" gutterBottom sx={{ fontSize: { xs: '1.75rem', md: '2.25rem' } }}>
              {campaign?.title || 'Đại Lễ Hội Bình Chọn & Tôn Vinh Âm Nhạc'}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 650, lineHeight: 1.6 }}>
              {campaign?.description || 'Bình chọn cho các nghệ sĩ, concert và sân khấu ấn tượng nhất năm. Mỗi tài khoản có hạn mức 5 lượt vote mỗi ngày.'}
            </Typography>
          </Box>
          <Box sx={{ p: 3, borderRadius: '12px', bgcolor: '#f8fafc', border: '1px solid #e2e8f0', minWidth: 200, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5, fontWeight: 600 }}>
              Lượt vote còn lại hôm nay
            </Typography>
            <Typography variant="h3" fontWeight={900} color="#0f172a">
              {remainingQuota} / 5
            </Typography>
          </Box>
        </Box>

        {/* Category Filters */}
        <Stack direction="row" spacing={1.5} mb={4} overflow="auto" pb={1}>
          {categories.map((cat) => (
            <Button
              key={cat.key}
              variant={selectedCat === cat.key ? 'contained' : 'outlined'}
              onClick={() => setSelectedCat(cat.key)}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                px: 3,
                py: 1,
                fontWeight: 700,
                bgcolor: selectedCat === cat.key ? '#0f172a' : 'transparent',
                color: selectedCat === cat.key ? '#ffffff' : '#475569',
                borderColor: '#cbd5e1',
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: selectedCat === cat.key ? '#1e293b' : '#f1f5f9',
                  borderColor: '#94a3b8',
                },
              }}
            >
              {cat.label}
            </Button>
          ))}
        </Stack>

        {/* Nominees Grid */}
        <Grid container spacing={3}>
          {filtered.map((nominee, idx) => {
            const rank = idx + 1;
            const progress = (nominee.voteCount / maxVotes) * 100;
            const hasVoted = votedIds.includes(nominee.id);

            return (
              <Grid size={{ xs: 12, md: 6 }} key={nominee.id}>
                <Card
                  elevation={0}
                  sx={{
                    p: 3,
                    borderRadius: '16px',
                    bgcolor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    gap: 3,
                    position: 'relative',
                    transition: 'border-color 0.2s',
                    '&:hover': {
                      borderColor: '#cbd5e1',
                    },
                  }}
                >
                  {/* Rank Badge */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      width: 28,
                      height: 28,
                      borderRadius: '8px',
                      bgcolor: RANK_COLORS[rank]?.bg || '#f1f5f9',
                      color: RANK_COLORS[rank]?.color || '#475569',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    #{rank}
                  </Box>

                  <CardMedia
                    component="img"
                    image={nominee.imageUrl}
                    alt={nominee.name}
                    sx={{ width: { xs: '100%', sm: 110 }, height: 110, borderRadius: '12px', objectFit: 'cover' }}
                  />

                  <Box sx={{ flexGrow: 1, width: '100%' }}>
                    <Typography variant="h6" fontWeight={800} color="#0f172a" gutterBottom sx={{ pr: 4 }}>
                      {nominee.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={2}>
                      {nominee.subtitle}
                    </Typography>

                    <Box mb={2}>
                      <Stack direction="row" justifyContent="space-between" mb={0.5}>
                        <Typography variant="caption" fontWeight={700} color="#0f172a">
                          {nominee.voteCount.toLocaleString()} votes
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {progress.toFixed(0)}%
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={progress}
                        sx={{
                          height: 6,
                          borderRadius: 3,
                          bgcolor: '#f1f5f9',
                          '& .MuiLinearProgress-bar': { bgcolor: '#0f172a', borderRadius: 3 },
                        }}
                      />
                    </Box>

                    <Button
                      fullWidth
                      variant={hasVoted ? 'outlined' : 'contained'}
                      startIcon={hasVoted ? <CheckCircleOutlineIcon /> : <HowToVoteOutlinedIcon />}
                      onClick={() => handleVote(nominee.id)}
                      disabled={votingLoadingId === nominee.id || remainingQuota <= 0}
                      sx={{
                        borderRadius: '10px',
                        fontWeight: 700,
                        textTransform: 'none',
                        py: 1,
                        bgcolor: hasVoted ? 'transparent' : '#0f172a',
                        color: hasVoted ? '#16a34a' : '#ffffff',
                        borderColor: hasVoted ? '#16a34a' : 'transparent',
                        boxShadow: 'none',
                        '&:hover': {
                          bgcolor: hasVoted ? '#f0fdf4' : '#1e293b',
                          borderColor: hasVoted ? '#15803d' : 'transparent',
                          boxShadow: 'none',
                        },
                      }}
                    >
                      {hasVoted ? 'Đã bình chọn' : 'Bình chọn ngay'}
                    </Button>
                  </Box>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Box>
  );
}