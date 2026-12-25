import { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  ButtonBase,
  Card,
  CardMedia,
  Chip,
  Collapse,
  Container,
  Divider,
  FormControlLabel,
  Grid2 as Grid,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import NearMeOutlinedIcon from '@mui/icons-material/NearMeOutlined';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import VerifiedIcon from '@mui/icons-material/Verified';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const pageBackground = '#111214';
const sectionBackground = '#2c2e34';

const sectionSx = {
  bgcolor: sectionBackground,
  color: '#f4f4f5',
  border: '1px solid #3c3e45',
  borderRadius: '12px',
  overflow: 'hidden',
};

function DetailSection({ title, children, action }) {
  return (
    <Paper variant="outlined" sx={sectionSx}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        sx={{
          px: { xs: 1.75, sm: 2.5 },
          py: 1.25,
          bgcolor: '#222429',
          borderBottom: '1px solid #3c3e45',
        }}
      >
        <Typography fontWeight={800} color="#2dc275">
          {title}
        </Typography>
        {action}
      </Stack>
      <Box sx={{ p: { xs: 1.75, sm: 2.5 } }}>{children}</Box>
    </Paper>
  );
}

function getTierChipStyle(tier, t) {
  if (tier.available <= 0) {
    return { bgcolor: '#512b31', color: '#fda4af', label: t.soldOut };
  }
  if (tier.available <= 10 || tier.statusType === 'LOW') {
    return { bgcolor: '#4a4026', color: '#fde68a', label: t.lowStock };
  }
  return { bgcolor: '#1d4031', color: '#86efac', label: t.available };
}

function formatSessionDate(session, event) {
  if (session.dateTitle) return session.dateTitle;
  if (!session.startDate) return event.dateTitle || event.dateDisplay || '';

  const date = new Date(session.startDate);
  if (Number.isNaN(date.getTime())) return event.dateTitle || event.dateDisplay || '';

  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function formatSessionTime(session, event) {
  if (session.timeRange) return session.timeRange;
  if (!session.startDate) return event.timeRange || '';

  const formatter = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
  const start = new Date(session.startDate);
  if (Number.isNaN(start.getTime())) return event.timeRange || '';

  const end = session.endDate ? new Date(session.endDate) : null;
  const startText = formatter.format(start);
  return end && !Number.isNaN(end.getTime())
    ? `${startText} - ${formatter.format(end)}`
    : startText;
}

export default function EventDetailPage({
  event,
  isSaved,
  onToggleSave,
  onShare,
  onBack,
  onBookTier,
  recommendedEvents = [],
  onOpenEvent,
}) {
  const { t } = useLanguage();
  const tiers = event.tiers || [];
  const firstAvailable = tiers.find((tier) => tier.available > 0) || tiers[0];
  const [selectedTierId, setSelectedTierId] = useState(firstAvailable?.id ?? '');
  const [following, setFollowing] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  useEffect(() => {
    const nextAvailable =
      tiers.find((tier) => tier.available > 0) || tiers[0];
    setSelectedTierId(nextAvailable?.id ?? '');
    setDescriptionExpanded(false);
    setFollowing(false);
  }, [event]);

  const selectedTier =
    tiers.find((tier) => String(tier.id) === String(selectedTierId)) || firstAvailable;
  const startingPrice = event.priceFrom ??
    (tiers.length ? Math.min(...tiers.map((tier) => tier.price)) : null);
  const sessions = event.sessions?.length
    ? event.sessions
    : [{ id: `event-${event.id}`, dateTitle: event.dateTitle, timeRange: event.timeRange }];
  const lineup = event.lineup || [];
  const description = event.description || '';
  const canBook = selectedTier && selectedTier.available > 0;
  const eventStatusIsLow = event.status === 'LOW';

  return (
    <Box sx={{ width: '100%', bgcolor: pageBackground, color: '#f4f4f5', py: { xs: 2, sm: 3 } }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent={{ xs: 'flex-start', sm: 'space-between' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          flexWrap="wrap"
          gap={1.5}
          mb={2}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={onBack}
            sx={{ color: '#d4d4d8', fontWeight: 600, px: 0.5 }}
          >
            {t.backToExplore}
          </Button>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={isSaved ? <FavoriteIcon /> : <FavoriteBorderIcon />}
              onClick={() => onToggleSave(event.id)}
              sx={{
                color: isSaved ? '#2dc275' : '#f4f4f5',
                borderColor: isSaved ? '#2dc275' : '#52525b',
              }}
            >
              {isSaved ? t.saved : t.saveEvent}
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<ShareOutlinedIcon />}
              onClick={() => onShare(event)}
              sx={{ color: '#f4f4f5', borderColor: '#52525b' }}
            >
              {t.share}
            </Button>
          </Stack>
        </Stack>

        <Card
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(260px, 0.72fr) minmax(0, 1.28fr)' },
            overflow: 'hidden',
            bgcolor: '#303238',
            color: '#fff',
            borderColor: '#3c3e45',
            borderRadius: '16px',
            mb: 3,
          }}
        >
          <Stack
            justifyContent="space-between"
            sx={{ p: { xs: 2.25, sm: 3 }, minHeight: { md: 300 } }}
          >
            <Box>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={1.5}>
                <Chip
                  label={event.category}
                  size="small"
                  sx={{ bgcolor: '#1f4433', color: '#86efac', fontWeight: 700 }}
                />
                {event.statusLabel && (
                  <Chip
                    label={event.statusLabel}
                    size="small"
                    sx={{
                      bgcolor: eventStatusIsLow ? '#4a4026' : '#1d4031',
                      color: eventStatusIsLow ? '#fde68a' : '#86efac',
                    }}
                  />
                )}
              </Stack>
              <Typography
                variant="h5"
                fontWeight={800}
                lineHeight={1.3}
                sx={{ overflowWrap: 'anywhere' }}
              >
                {event.title}
              </Typography>
              <Stack spacing={1.25} mt={2.25}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <CalendarTodayOutlinedIcon sx={{ color: '#2dc275', fontSize: 18, mt: 0.2 }} />
                  <Box>
                    <Typography fontSize={13.5} fontWeight={700}>
                      {event.dateTitle || event.dateDisplay}
                    </Typography>
                    <Typography variant="caption" color="#a1a1aa">
                      {event.timeRange}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <LocationOnOutlinedIcon sx={{ color: '#2dc275', fontSize: 18, mt: 0.2 }} />
                  <Box>
                    <Typography fontSize={13.5} fontWeight={700}>
                      {event.venueName || event.venue}
                    </Typography>
                    <Typography variant="caption" color="#a1a1aa">
                      {event.venueArea}
                    </Typography>
                  </Box>
                </Stack>
              </Stack>
            </Box>

            <Box mt={2.5}>
              <Divider sx={{ borderColor: '#52525b', mb: 1.5 }} />
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'stretch', sm: 'center' }}
                gap={1.25}
              >
                <Box>
                  <Typography variant="caption" color="#d4d4d8">
                    {t.fromPrice}
                  </Typography>
                  <Typography fontWeight={800} fontSize={18} color="#2dc275">
                    {startingPrice == null ? t.noTicketTiers : formatVnd(startingPrice)}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  disabled={!canBook}
                  onClick={() => onBookTier(event, selectedTier.id)}
                  sx={{
                    bgcolor: '#2dc275',
                    color: '#062b18',
                    fontWeight: 800,
                    '&:hover': { bgcolor: '#24a863' },
                    '&.Mui-disabled': { bgcolor: '#52525b', color: '#a1a1aa' },
                  }}
                >
                  {t.buyNow}
                </Button>
              </Stack>
            </Box>
          </Stack>

          <Box sx={{ minHeight: { xs: 220, sm: 300 }, bgcolor: '#18181b' }}>
            <CardMedia
              component="img"
              image={event.image}
              alt={event.title}
              sx={{ width: '100%', height: '100%', minHeight: { xs: 220, sm: 300 }, objectFit: 'cover' }}
            />
          </Box>
        </Card>

        <Stack spacing={2}>
          <DetailSection title={t.eventAbout}>
            <Collapse in={descriptionExpanded || description.length <= 260} collapsedSize={88}>
              <Typography color="#e4e4e7" fontSize={14} lineHeight={1.8}>
                {description || t.noEventDescription}
              </Typography>
            </Collapse>
            {description.length > 260 && (
              <Button
                size="small"
                endIcon={<ExpandMoreIcon sx={{ transform: descriptionExpanded ? 'rotate(180deg)' : 'none' }} />}
                onClick={() => setDescriptionExpanded((expanded) => !expanded)}
                sx={{ color: '#2dc275', mt: 0.5, px: 0 }}
              >
                {descriptionExpanded ? t.seeLess : t.seeMore}
              </Button>
            )}
            {event.descriptionImage && (
              <Box
                component="img"
                src={event.descriptionImage}
                alt={event.title}
                sx={{ display: 'block', width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 2, mt: 2 }}
              />
            )}
          </DetailSection>

          <DetailSection title={t.eventArtists}>
            {lineup.length ? (
              <Grid container spacing={1.25}>
                {lineup.map((artist) => (
                  <Grid key={artist} size={{ xs: 12, sm: 6, md: 4 }}>
                    <Paper
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.25,
                        p: 1.25,
                        bgcolor: '#3a3d45',
                        color: '#f4f4f5',
                        borderRadius: '10px',
                      }}
                    >
                      <Avatar sx={{ width: 40, height: 40, bgcolor: '#1d4031', color: '#86efac', fontWeight: 800 }}>
                        {artist.trim().charAt(0).toUpperCase()}
                      </Avatar>
                      <Typography fontSize={13.5} fontWeight={700}>{artist}</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography color="#a1a1aa" fontSize={14}>{t.noLineup}</Typography>
            )}
          </DetailSection>

          <DetailSection
            title={t.eventSchedule}
            action={
              <Typography variant="caption" color="#a1a1aa">
                {sessions.length} {t.sessionsCount}
              </Typography>
            }
          >
            <Stack spacing={2}>
              {sessions.map((session, index) => (
                <Box key={session.id ?? session.sessionId ?? index}>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                    gap={1.25}
                    mb={1.5}
                  >
                    <Box>
                      <Typography fontWeight={700} fontSize={14}>
                        {formatSessionDate(session, event)}
                      </Typography>
                      <Typography variant="caption" color="#a1a1aa">
                        {formatSessionTime(session, event)}
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      size="small"
                      disabled={!canBook}
                      onClick={() => onBookTier(event, selectedTier.id)}
                      sx={{
                        bgcolor: '#2dc275',
                        color: '#062b18',
                        fontWeight: 800,
                        '&:hover': { bgcolor: '#24a863' },
                        '&.Mui-disabled': { bgcolor: '#52525b', color: '#a1a1aa' },
                      }}
                    >
                      {t.buyNow}
                    </Button>
                  </Stack>
                  <Divider sx={{ borderColor: '#45474f', mb: 1.5 }} />
                  <Typography variant="caption" fontWeight={800} color="#d4d4d8" display="block" mb={1}>
                    {t.eventTicketInfo}
                  </Typography>
                  {tiers.length ? (
                    <RadioGroup
                      value={selectedTier ? String(selectedTier.id) : ''}
                      onChange={(e) => setSelectedTierId(e.target.value)}
                    >
                      <Stack spacing={0.75}>
                        {tiers.map((tier) => {
                          const soldOut = tier.available <= 0;
                          const chip = getTierChipStyle(tier, t);
                          return (
                            <Paper
                              key={tier.id}
                              sx={{
                                px: 1.25,
                                py: 0.75,
                                bgcolor: '#3a3d45',
                                color: '#f4f4f5',
                                border: `1px solid ${String(tier.id) === String(selectedTier?.id) ? '#2dc275' : '#484a52'}`,
                                borderRadius: '9px',
                              }}
                            >
                              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                                <FormControlLabel
                                  value={String(tier.id)}
                                  disabled={soldOut}
                                  control={<Radio size="small" sx={{ color: '#a1a1aa', '&.Mui-checked': { color: '#2dc275' } }} />}
                                  label={
                                    <Box>
                                      <Typography fontSize={13} fontWeight={700}>{tier.name}</Typography>
                                      {tier.subtitle && <Typography variant="caption" color="#a1a1aa">{tier.subtitle}</Typography>}
                                    </Box>
                                  }
                                  sx={{ m: 0, flex: 1, minWidth: 0 }}
                                />
                                <Stack alignItems="flex-end" spacing={0.5}>
                                  <Typography fontSize={13} fontWeight={800} color="#2dc275">
                                    {formatVnd(tier.price)}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={chip.label}
                                    sx={{ height: 20, bgcolor: chip.bgcolor, color: chip.color, fontSize: 10.5, fontWeight: 700 }}
                                  />
                                </Stack>
                              </Stack>
                            </Paper>
                          );
                        })}
                      </Stack>
                    </RadioGroup>
                  ) : (
                    <Typography color="#a1a1aa" fontSize={13}>{t.noTicketTiers}</Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </DetailSection>

          <DetailSection title={t.eventOrganizer}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.75} alignItems={{ xs: 'flex-start', sm: 'center' }}>
              <Avatar
                variant="rounded"
                sx={{ width: 64, height: 64, bgcolor: '#fff', color: '#222', fontWeight: 800, borderRadius: '10px' }}
              >
                {event.organizer?.initials || event.organizer?.name?.slice(0, 2).toUpperCase() || '?'}
              </Avatar>
              <Box flex={1}>
                <Stack direction="row" spacing={0.75} alignItems="center" mb={0.5}>
                  <Typography fontWeight={800} fontSize={14.5}>{event.organizer?.name || t.eventOrganizer}</Typography>
                  {event.organizer?.verified && <VerifiedIcon sx={{ fontSize: 16, color: '#2dc275' }} />}
                </Stack>
                <Typography variant="body2" color="#c4c4cc" lineHeight={1.6}>
                  {event.organizer?.subtitle || t.organizerDescriptionUnavailable}
                </Typography>
              </Box>
              <Button
                variant={following ? 'contained' : 'outlined'}
                onClick={() => setFollowing((value) => !value)}
                sx={{
                  color: following ? '#062b18' : '#f4f4f5',
                  bgcolor: following ? '#2dc275' : 'transparent',
                  borderColor: '#52525b',
                  whiteSpace: 'nowrap',
                }}
              >
                {following ? t.following : t.follow}
              </Button>
            </Stack>
          </DetailSection>

          {recommendedEvents.length > 0 && (
            <DetailSection title={t.eventRecommendations}>
              <Grid container spacing={1.5}>
                {recommendedEvents.slice(0, 8).map((recommendedEvent) => (
                  <Grid key={recommendedEvent.id} size={{ xs: 6, sm: 4, md: 3 }}>
                    <ButtonBase
                      onClick={() => onOpenEvent?.(recommendedEvent)}
                      sx={{ display: 'block', width: '100%', textAlign: 'left', borderRadius: '10px', overflow: 'hidden' }}
                    >
                      <Card
                        sx={{
                          height: '100%',
                          bgcolor: '#3a3d45',
                          color: '#fff',
                          borderColor: '#484a52',
                          borderRadius: '10px',
                        }}
                      >
                        <CardMedia
                          component="img"
                          image={recommendedEvent.image}
                          alt={recommendedEvent.title}
                          sx={{ height: { xs: 92, sm: 130 }, objectFit: 'cover' }}
                        />
                        <Box sx={{ p: 1.25 }}>
                          <Typography
                            fontSize={12.5}
                            fontWeight={700}
                            lineHeight={1.4}
                            sx={{
                              display: '-webkit-box',
                              WebkitBoxOrient: 'vertical',
                              WebkitLineClamp: 2,
                              overflow: 'hidden',
                              minHeight: 35,
                            }}
                          >
                            {recommendedEvent.title}
                          </Typography>
                          <Typography fontSize={12} fontWeight={800} color="#2dc275" mt={0.75}>
                            {t.fromPrice} {formatVnd(recommendedEvent.priceFrom)}
                          </Typography>
                          <Typography variant="caption" color="#a1a1aa">
                            {recommendedEvent.shortDate} · {recommendedEvent.city}
                          </Typography>
                        </Box>
                      </Card>
                    </ButtonBase>
                  </Grid>
                ))}
              </Grid>
            </DetailSection>
          )}
        </Stack>

        <Button
          startIcon={<NearMeOutlinedIcon />}
          onClick={() =>
            window.open(
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.venue)}`,
              '_blank',
              'noopener,noreferrer'
            )
          }
          sx={{ color: '#a1a1aa', mt: 1, px: 0 }}
        >
          {t.directions}
        </Button>
      </Container>
    </Box>
  );
}
