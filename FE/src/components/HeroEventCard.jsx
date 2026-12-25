import {
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { formatVnd } from '../data/events';

export default function HeroEventCard({ event, onBook }) {
  if (!event) return null;
  const isLow = event.status === 'LOW';

  return (
    <Card
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.38fr 1fr' },
        borderRadius: '16px',
        overflow: 'hidden',
        mb: 4.5,
      }}
    >
      <Box
        sx={{
          position: 'relative',
          minHeight: { xs: 240, md: 330 },
          bgcolor: '#2a0a18',
        }}
      >
        <Box
          component="img"
          src={event.image}
          alt={event.title}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
        <Chip
          label="Nổi bật"
          size="small"
          sx={{
            position: 'absolute',
            top: 16,
            left: 16,
            bgcolor: 'primary.main',
            color: '#fff',
            fontWeight: 600,
          }}
        />
      </Box>

      <Box
        sx={{
          p: { xs: 2.5, md: 3.5 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={1.5}
          >
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              {event.categoryLabel}
            </Typography>
            <Chip
              label={event.statusLabel}
              size="small"
              sx={{
                bgcolor: isLow ? '#fef9c3' : '#dcfce7',
                color: isLow ? '#a16207' : '#15803d',
                fontWeight: 600,
                borderRadius: '6px',
              }}
            />
          </Stack>

          <Typography
            variant="h5"
            fontWeight={800}
            letterSpacing="-0.02em"
            lineHeight={1.25}
            mb={2}
          >
            {event.title}
          </Typography>

          <Stack spacing={1} mb={3}>
            <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
              <CalendarTodayOutlinedIcon sx={{ fontSize: 16, color: '#64748b' }} />
              <Typography variant="body2">{event.dateDisplay}</Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
              <LocationOnOutlinedIcon sx={{ fontSize: 16, color: '#64748b' }} />
              <Typography variant="body2">{event.venue}</Typography>
            </Stack>
          </Stack>
        </Box>

        <Box>
          <Divider sx={{ mb: 2.25 }} />
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="flex-end"
          >
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Giá vé từ
              </Typography>
              <Typography
                variant="h5"
                fontWeight={800}
                color="primary.main"
                letterSpacing="-0.02em"
              >
                {formatVnd(event.priceFrom)}
              </Typography>
            </Box>

            <Button
              variant="contained"
              size="large"
              onClick={() => onBook(event)}
              sx={{ px: 3, py: 1.25 }}
            >
              Đặt vé ngay
            </Button>
          </Stack>
        </Box>
      </Box>
    </Card>
  );
}
