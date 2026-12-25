import {
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { formatVnd } from '../data/events';

export default function EventCard({ event, onBook }) {
  const isLow = event.status === 'LOW';

  return (
    <Card
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        transition: 'transform 0.18s ease, box-shadow 0.18s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
        },
      }}
    >
      <CardMedia
        component="img"
        height="175"
        image={event.image}
        alt={event.title}
        sx={{ objectFit: 'cover' }}
      />
      <CardContent
        sx={{
          p: 2,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          mb={1}
        >
          <Typography variant="caption" color="text.secondary" fontWeight={500}>
            {event.category}
          </Typography>
          <Chip
            label={event.statusLabel}
            size="small"
            sx={{
              height: 22,
              fontSize: 11.5,
              bgcolor: isLow ? '#fef9c3' : '#dcfce7',
              color: isLow ? '#a16207' : '#15803d',
              fontWeight: 600,
              borderRadius: '6px',
            }}
          />
        </Stack>

        <Typography
          variant="subtitle1"
          fontWeight={700}
          lineHeight={1.35}
          mb={0.75}
        >
          {event.title}
        </Typography>

        <Typography variant="caption" color="text.secondary" mb={2}>
          {event.shortDate} · {event.venue}
        </Typography>

        <Box sx={{ mt: 'auto' }}>
          <Divider sx={{ mb: 1.5, borderColor: '#f1f5f9' }} />
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Typography variant="body2" fontWeight={700} color="primary.main">
              Từ {formatVnd(event.priceFrom)}
            </Typography>
            <Button
              size="small"
              onClick={() => onBook(event)}
              sx={{
                color: 'text.secondary',
                fontSize: 12.5,
                p: 0,
                minWidth: 'auto',
                '&:hover': { color: 'primary.main', bgcolor: 'transparent' },
              }}
            >
              Xem chi tiết
            </Button>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}
