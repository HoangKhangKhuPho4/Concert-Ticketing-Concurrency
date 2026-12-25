import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardMedia,
  Chip,
  Container,
  Grid2 as Grid,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import StarIcon from '@mui/icons-material/Star';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SearchIcon from '@mui/icons-material/Search';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const DESTINATIONS = [
  {
    city: 'TP. Hồ Chí Minh',
    label: 'TP. Hồ Chí Minh',
    image:
      'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=700&q=80',
  },
  {
    city: 'Hà Nội',
    label: 'Hà Nội',
    image:
      'https://images.unsplash.com/photo-1509030450996-dd1a26dda07a?auto=format&fit=crop&w=700&q=80',
  },
  {
    city: 'Đà Nẵng',
    label: 'Đà Nẵng',
    image:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=700&q=80',
  },
  {
    city: 'ALL',
    label: 'Khám phá tất cả',
    image:
      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=700&q=80',
  },
];

function DarkEventCard({ event, onOpenDetail, t }) {
  return (
    <Card
      onClick={() => onOpenDetail(event)}
      sx={{
        bgcolor: 'transparent',
        border: 'none',
        boxShadow: 'none',
        cursor: 'pointer',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover img': { transform: 'scale(1.03)' },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          borderRadius: '12px',
          overflow: 'hidden',
          aspectRatio: '16 / 9',
          bgcolor: '#18181b',
          mb: 1.25,
        }}
      >
        <CardMedia
          component="img"
          image={event.image}
          alt={event.title}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 0.25s ease',
          }}
        />
        {event.status === 'LOW' && (
          <Chip
            label={t.lowStock}
            size="small"
            sx={{
              position: 'absolute',
              top: 10,
              right: 10,
              height: 22,
              fontSize: 11,
              fontWeight: 700,
              bgcolor: '#fef9c3',
              color: '#a16207',
            }}
          />
        )}
      </Box>

      <Typography
        fontWeight={700}
        fontSize={14.5}
        color="#ffffff"
        lineHeight={1.35}
        mb={0.75}
        sx={{
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          minHeight: 39,
        }}
      >
        {event.title}
      </Typography>

      <Typography fontWeight={700} fontSize={14} color="#2dc275" mb={0.5}>
        {t.fromPrice} {formatVnd(event.priceFrom)}
      </Typography>

      <Stack
        direction="row"
        spacing={0.75}
        alignItems="center"
        color="#a1a1aa"
        mt="auto"
      >
        <CalendarTodayOutlinedIcon sx={{ fontSize: 13 }} />
        <Typography variant="caption" color="#a1a1aa">
          {event.shortDate}
        </Typography>
      </Stack>
    </Card>
  );
}

function SectionHeader({ title, icon, onSeeMore, seeMoreLabel }) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      mb={2.25}
    >
      <Stack direction="row" spacing={1} alignItems="center">
        {icon}
        <Typography variant="h6" fontWeight={700} color="#ffffff">
          {title}
        </Typography>
      </Stack>

      {onSeeMore && (
        <Button
          size="small"
          endIcon={<ChevronRightIcon fontSize="small" />}
          onClick={onSeeMore}
          sx={{
            color: '#a1a1aa',
            fontSize: 13,
            '&:hover': { color: '#2dc275', bgcolor: 'transparent' },
          }}
        >
          {seeMoreLabel}
        </Button>
      )}
    </Stack>
  );
}

export default function HomeExploreView({
  events,
  filteredEvents,
  isFiltering,
  searchQuery,
  onSearchChange,
  onResetFilters,
  onSelectCity,
  onSelectCategory,
  onOpenDetail,
}) {
  const { t } = useLanguage();
  const heroPair = [events[0], events[1]].filter(Boolean);
  const specialEvents = events.slice(0, 4);
  const trendingEvents = events.slice(0, 4);
  const musicEvents = events.filter((e) => e.category === 'Âm nhạc');
  const stageAndSport = events.filter(
    (e) => e.category === 'Sân khấu' || e.category === 'Thể thao' || e.category === 'Hội thảo'
  );

  return (
    <Box
      sx={{
        bgcolor: '#27272a',
        backgroundImage:
          'radial-gradient(ellipse 80% 320px at 50% 0%, rgba(45, 194, 117, 0.22), transparent)',
        minHeight: 'calc(100vh - 112px)',
        pt: 3,
        pb: 8,
      }}
    >
      <Container maxWidth="lg">
        {/* Mobile Search Bar */}
        <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 2.5 }}>
          <TextField
            fullWidth
            size="small"
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            sx={{
              bgcolor: '#fff',
              borderRadius: '8px',
              '& fieldset': { border: 'none' },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        {/* Active Search / Filter Results */}
        {isFiltering && (
          <Box mb={5}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              mb={2}
            >
              <Typography variant="h6" fontWeight={700} color="#fff">
                {t.searchResults} ({filteredEvents.length})
              </Typography>
              <Button
                size="small"
                onClick={onResetFilters}
                sx={{ color: '#2dc275' }}
              >
                {t.clearFilters}
              </Button>
            </Stack>

            {filteredEvents.length > 0 ? (
              <Grid container spacing={2.5}>
                {filteredEvents.map((ev) => (
                  <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                    <DarkEventCard event={ev} onOpenDetail={onOpenDetail} t={t} />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box
                sx={{
                  p: 5,
                  textAlign: 'center',
                  borderRadius: '12px',
                  bgcolor: '#18181b',
                  border: '1px dashed #3f3f46',
                }}
              >
                <Typography color="#a1a1aa" mb={1.5}>
                  {t.noEventsFound}
                </Typography>
                <Button
                  variant="outlined"
                  onClick={onResetFilters}
                  sx={{ color: '#2dc275', borderColor: '#2dc275' }}
                >
                  {t.resetFilters}
                </Button>
              </Box>
            )}
          </Box>
        )}

        {/* 1. Dual Hero Banner Carousel */}
        <Grid container spacing={2.5} mb={5}>
          {heroPair.map((ev) => (
            <Grid key={ev.id} size={{ xs: 12, md: 6 }}>
              <Card
                onClick={() => onOpenDetail(ev)}
                sx={{
                  position: 'relative',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  border: '1px solid rgba(255,255,255,0.08)',
                  aspectRatio: '16 / 9',
                  cursor: 'pointer',
                  '&:hover img': { transform: 'scale(1.03)' },
                }}
              >
                <Box
                  component="img"
                  src={ev.image}
                  alt={ev.title}
                  sx={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    transition: 'transform 0.3s ease',
                  }}
                />
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background:
                      'linear-gradient(180deg, rgba(0,0,0,0.05) 35%, rgba(0,0,0,0.82) 100%)',
                    p: 2.5,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                  }}
                >
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    color="#fff"
                    lineHeight={1.25}
                    mb={0.5}
                  >
                    {ev.title}
                  </Typography>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={1.5}
                  >
                    <Typography variant="caption" color="#e4e4e7">
                      {ev.dateDisplay} · {ev.venueName}
                    </Typography>
                    <Button
                      size="small"
                      variant="contained"
                      sx={{
                        bgcolor: '#ffffff',
                        color: '#0f172a',
                        fontSize: 12,
                        fontWeight: 700,
                        borderRadius: '8px',
                        px: 1.75,
                        whiteSpace: 'nowrap',
                        '&:hover': { bgcolor: '#2dc275', color: '#fff' },
                      }}
                    >
                      {t.viewDetails}
                    </Button>
                  </Stack>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* 2. Sự kiện đặc biệt */}
        <Box mb={5}>
          <SectionHeader
            title={t.specialEvents}
            icon={<StarIcon sx={{ color: '#facc15', fontSize: 20 }} />}
          />
          <Grid container spacing={2.5}>
            {specialEvents.map((ev) => (
              <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  onClick={() => onOpenDetail(ev)}
                  sx={{
                    position: 'relative',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.08)',
                    aspectRatio: '3 / 4',
                    cursor: 'pointer',
                    '&:hover img': { transform: 'scale(1.04)' },
                  }}
                >
                  <Box
                    component="img"
                    src={ev.image}
                    alt={ev.title}
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transition: 'transform 0.3s ease',
                    }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0.08) 40%, rgba(0,0,0,0.88) 100%)',
                      p: 2,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <Typography
                      fontWeight={700}
                      fontSize={14.5}
                      color="#fff"
                      lineHeight={1.3}
                      mb={0.5}
                    >
                      {ev.title}
                    </Typography>
                    <Typography
                      fontWeight={700}
                      fontSize={13.5}
                      color="#2dc275"
                      mb={1}
                    >
                      {t.fromPrice} {formatVnd(ev.priceFrom)}
                    </Typography>
                    <Button
                      size="small"
                      fullWidth
                      variant="contained"
                      sx={{
                        bgcolor: '#2dc275',
                        color: '#fff',
                        borderRadius: '8px',
                        '&:hover': { bgcolor: '#24a863' },
                      }}
                    >
                      {t.viewDetails}
                    </Button>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* 3. Sự kiện xu hướng (Ranked 1-4) */}
        <Box mb={5}>
          <SectionHeader
            title={t.trendingEvents}
            icon={<LocalFireDepartmentIcon sx={{ color: '#fb923c', fontSize: 22 }} />}
          />
          <Grid container spacing={2.5}>
            {trendingEvents.map((ev, index) => (
              <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <Box
                  onClick={() => onOpenDetail(ev)}
                  sx={{
                    position: 'relative',
                    cursor: 'pointer',
                    pl: 2.5,
                    '&:hover img': { transform: 'scale(1.03)' },
                  }}
                >
                  <Typography
                    sx={{
                      position: 'absolute',
                      left: 0,
                      bottom: 42,
                      zIndex: 2,
                      fontSize: 64,
                      fontWeight: 900,
                      lineHeight: 0.85,
                      color: '#2dc275',
                      textShadow: '0 4px 16px rgba(0,0,0,0.85)',
                      userSelect: 'none',
                    }}
                  >
                    {index + 1}
                  </Typography>

                  <Box
                    sx={{
                      borderRadius: '12px',
                      overflow: 'hidden',
                      aspectRatio: '16 / 9',
                      mb: 1,
                      bgcolor: '#18181b',
                    }}
                  >
                    <Box
                      component="img"
                      src={ev.image}
                      alt={ev.title}
                      sx={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transition: 'transform 0.25s ease',
                      }}
                    />
                  </Box>

                  <Typography
                    fontWeight={700}
                    fontSize={13.5}
                    color="#fff"
                    noWrap
                  >
                    {ev.title}
                  </Typography>
                  <Typography fontWeight={700} fontSize={13} color="#2dc275">
                    {t.fromPrice} {formatVnd(ev.priceFrom)}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* 4. Promo Banner */}
        <Box
          sx={{
            mb: 5,
            p: { xs: 2.5, md: 3 },
            borderRadius: '14px',
            background:
              'linear-gradient(90deg, #064e3b 0%, #2dc275 55%, #0f172a 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 46,
                height: 46,
                borderRadius: '12px',
                bgcolor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
            >
              <ConfirmationNumberOutlinedIcon />
            </Box>
            <Box>
              <Typography fontWeight={800} fontSize={17} color="#fff">
                {t.promoTitle}
              </Typography>
              <Typography variant="body2" color="rgba(255,255,255,0.9)">
                {t.promoSubtitle}
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="contained"
            onClick={() => onOpenDetail(events[0])}
            sx={{
              bgcolor: '#fff',
              color: '#0f172a',
              fontWeight: 700,
              px: 2.5,
              '&:hover': { bgcolor: '#f1f5f9' },
            }}
          >
            {t.huntTicketsNow}
          </Button>
        </Box>

        {/* 5. Nhạc sống */}
        <Box mb={5}>
          <SectionHeader
            title={t.liveMusic}
            seeMoreLabel={t.seeMore}
            onSeeMore={() => onSelectCategory('Âm nhạc')}
          />
          <Grid container spacing={2.5}>
            {musicEvents.map((ev) => (
              <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <DarkEventCard event={ev} onOpenDetail={onOpenDetail} t={t} />
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* 6. Sân khấu, Thể thao & Hội thảo */}
        <Box mb={5}>
          <SectionHeader
            title={t.stageSportsConf}
            seeMoreLabel={t.seeMore}
            onSeeMore={() => onSelectCategory('Sân khấu')}
          />
          <Grid container spacing={2.5}>
            {stageAndSport.map((ev) => (
              <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <DarkEventCard event={ev} onOpenDetail={onOpenDetail} t={t} />
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* 7. Điểm đến thú vị */}
        <Box>
          <SectionHeader title={t.interestingDestinations} />
          <Grid container spacing={2.5}>
            {DESTINATIONS.map((dest) => (
              <Grid key={dest.label} size={{ xs: 6, md: 3 }}>
                <Card
                  sx={{
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: 'none',
                    position: 'relative',
                    aspectRatio: '4 / 5',
                  }}
                >
                  <CardActionArea
                    onClick={() => {
                      onSelectCity(dest.city);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    sx={{ height: '100%' }}
                  >
                    <Box
                      component="img"
                      src={dest.image}
                      alt={dest.label}
                      sx={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                    <Box
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(180deg, transparent 45%, rgba(0,0,0,0.8) 100%)',
                        p: 2,
                        display: 'flex',
                        alignItems: 'flex-end',
                      }}
                    >
                      <Typography fontWeight={800} fontSize={18} color="#fff">
                        {dest.city === 'ALL' ? t.exploreAll : dest.label}
                      </Typography>
                    </Box>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Container>
    </Box>
  );
}
