import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardMedia,
  Chip,
  Container,
  Divider,
  Grid2 as Grid,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';
import {
  CalendarTodayOutlined,
  CancelOutlined,
  CheckCircleOutlined,
  ConfirmationNumberOutlined,
  DownloadOutlined,
  EventSeatOutlined,
  ExpandLessOutlined,
  LocationOnOutlined,
  PictureAsPdfOutlined,
  ReceiptLongOutlined,
  ScheduleOutlined,
  WarningOutlined,
} from '@mui/icons-material';
import { formatVnd } from '../data/events';
import { bookingApi } from '../api/booking';
import { useLanguage } from '../i18n/LanguageContext';

const STATUS_CONFIG = {
  PAID: { label: 'Đã thanh toán', bg: 'rgba(45,194,117,0.16)', color: '#2dc275', icon: CheckCircleOutlined },
  HOLDING: { label: 'Đang giữ chỗ', bg: 'rgba(245,158,11,0.16)', color: '#fbbf24', icon: ScheduleOutlined },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', bg: 'rgba(56,189,248,0.16)', color: '#38bdf8', icon: ReceiptLongOutlined },
  EXPIRED: { label: 'Đã hết hạn', bg: 'rgba(239,68,68,0.16)', color: '#f87171', icon: CancelOutlined },
  CANCELLED: { label: 'Đã hủy', bg: 'rgba(161,161,170,0.16)', color: '#a1a1aa', icon: CancelOutlined },
};

const TAB_CONFIG = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PAID', label: 'Thành công' },
  { key: 'PENDING', label: 'Đang xử lý' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

function formatRemainingCountdown(expiresAt, nowMs) {
  if (!expiresAt) return null;
  const diffSec = Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return null;
  const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function BookingCard({ booking, nowMs, onViewTickets, onPayNow }) {
  const statusConfig = STATUS_CONFIG[booking.bookingStatus] || {
    label: booking.bookingStatus,
    bg: 'rgba(161,161,170,0.16)',
    color: '#a1a1aa',
  };
  const eventDate = booking.startDate ? new Date(booking.startDate) : null;
  const dateDisplay = eventDate
    ? eventDate.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Đang cập nhật lịch';
  const isExpired = ['EXPIRED', 'CANCELLED'].includes(booking.bookingStatus);
  const isPendingHold = ['HOLDING', 'PENDING_PAYMENT'].includes(booking.bookingStatus);
  const remainingLabel = isPendingHold ? formatRemainingCountdown(booking.expiresAt, nowMs) : null;
  const canPay = isPendingHold && Boolean(remainingLabel);

  return (
    <Card
      sx={{
        bgcolor: '#18181b',
        borderColor: '#3f3f46',
        color: '#fff',
        borderRadius: '14px',
        overflow: 'hidden',
        transition: 'border-color 0.2s, background-color 0.2s',
        '&:hover': { borderColor: '#2dc275', bgcolor: '#202024' },
      }}
    >
      <Grid container>
        <Grid size={{ xs: 12, sm: 3 }} sx={{ bgcolor: '#09090b', minHeight: 132 }}>
          {booking.eventImageUrl ? (
            <Box
              component="img"
              src={booking.eventImageUrl}
              alt={booking.eventTitle}
              sx={{ width: '100%', height: '100%', minHeight: 132, maxHeight: 168, objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Box sx={{ width: '100%', height: '100%', minHeight: 132, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#52525b' }}>
              <ConfirmationNumberOutlined fontSize="large" />
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, sm: 9 }} sx={{ p: 2, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5 }}>
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1.5}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="caption" color="#2dc275" fontWeight={700} display="block" mb={0.25}>
                  #TFL-{booking.bookingId}
                </Typography>
                <Typography fontWeight={700} fontSize={15.5} color="#fff" noWrap>
                  {booking.eventTitle}
                </Typography>
                <Typography variant="body2" color="#a1a1aa" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
                  <LocationOnOutlined sx={{ fontSize: 15 }} />
                  {[booking.venueName, booking.city].filter(Boolean).join(', ')}
                </Typography>
              </Box>

              <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                <Typography fontWeight={700} color="#2dc275" mb={0.5}>
                  {formatVnd(booking.totalAmount)}
                </Typography>
                <Chip
                  label={statusConfig.label}
                  size="small"
                  sx={{ bgcolor: statusConfig.bg, color: statusConfig.color, fontWeight: 600 }}
                />
              </Box>
            </Stack>

            <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center" mt={1.25} color="#d4d4d8">
              <Stack direction="row" spacing={0.5} alignItems="center">
                <CalendarTodayOutlined sx={{ fontSize: 14, color: '#a1a1aa' }} />
                <Typography variant="caption" color="#d4d4d8">{dateDisplay}</Typography>
              </Stack>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <ConfirmationNumberOutlined sx={{ fontSize: 14, color: '#a1a1aa' }} />
                <Typography variant="caption" color="#d4d4d8">{booking.numberOfTickets} vé</Typography>
              </Stack>
            </Stack>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            {booking.bookingStatus === 'PAID' && (
              <Button
                startIcon={<EventSeatOutlined />}
                variant="contained"
                size="small"
                onClick={() => onViewTickets(booking)}
                sx={{ bgcolor: '#2dc275', color: '#fff', fontWeight: 700, '&:hover': { bgcolor: '#24a863' } }}
              >
                Xem vé QR
              </Button>
            )}
            {canPay && (
              <>
                <Chip
                  icon={<ScheduleOutlined sx={{ color: '#fbbf24 !important' }} />}
                  label={`Còn lại ${remainingLabel}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(245,158,11,0.14)', color: '#fbbf24', fontWeight: 600 }}
                />
                <Button
                  startIcon={<ReceiptLongOutlined />}
                  variant="contained"
                  size="small"
                  onClick={() => onPayNow(booking)}
                  sx={{ bgcolor: '#f59e0b', color: '#111827', fontWeight: 700, '&:hover': { bgcolor: '#d97706' } }}
                >
                  Tiếp tục thanh toán
                </Button>
              </>
            )}
            {isExpired && (
              <Typography variant="caption" color="#71717a">
                {booking.bookingStatus === 'CANCELLED' ? 'Đơn hàng đã hủy' : 'Đơn giữ chỗ đã hết hạn'}
              </Typography>
            )}
          </Stack>
        </Grid>
      </Grid>
    </Card>
  );
}

function TicketQrModal({ ticket, event, onClose, onDownload }) {
  if (!ticket?.qrPayload) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        bgcolor: 'rgba(0,0,0,0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300,
        p: 2,
      }}
      onClick={onClose}
    >
      <Paper
        elevation={24}
        sx={{
          width: '100%',
          maxWidth: 420,
          bgcolor: 'white',
          borderRadius: '24px',
          p: 3,
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <IconButton onClick={onClose} sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}>
          <ExpandLessOutlined />
        </IconButton>

        <Stack spacing={2} alignItems="center" textAlign="center">
          <Box sx={{ p: 2, bgcolor: 'white', borderRadius: '16px', boxShadow: 1, minWidth: 260 }}>
            <QRCodeSVG value={ticket.qrPayload} size={220} level="H" includeMargin />
          </Box>

          <Box>
            <Typography variant="h6" fontWeight={800} noWrap>
              {event?.eventTitle || 'Sự kiện'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {[event?.venueName, event?.city].filter(Boolean).join(', ')}
            </Typography>
          </Box>

          <Card variant="outlined" sx={{ width: '100%', p: 2 }}>
            <Stack spacing={1.25} alignItems="stretch">
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">Hạng vé</Typography>
                <Typography variant="subtitle1" fontWeight={600}>{ticket.ticketType}</Typography>
              </Stack>
              {ticket.seatCode && (
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="subtitle2" color="text.secondary">Ghế</Typography>
                  <Typography variant="subtitle1" fontWeight={600} color="primary.main">{ticket.seatCode}</Typography>
                </Stack>
              )}
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle2" color="text.secondary">Giá vé</Typography>
                <Typography variant="subtitle1" fontWeight={700} color="primary.main">{formatVnd(ticket.price)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle2" color="text.secondary">Trạng thái vé</Typography>
                <Chip
                  size="small"
                  label={ticket.availabilityStatus === 'CHECKED_IN' ? 'Đã sử dụng' : 'Sẵn sàng sử dụng'}
                  color={ticket.availabilityStatus === 'CHECKED_IN' ? 'default' : 'success'}
                  variant="outlined"
                />
              </Stack>
            </Stack>
          </Card>

          <Alert severity="warning" sx={{ width: '100%', textAlign: 'left' }}>
            <WarningOutlined fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
            Không chia sẻ ảnh chụp QR để bảo mật vé của bạn.
          </Alert>

          <Stack direction="row" spacing={2} sx={{ width: '100%', mt: 1 }}>
            <Button fullWidth startIcon={<DownloadOutlined />} variant="outlined" onClick={onDownload}>
              Tải QR (PNG)
            </Button>
            <Button fullWidth startIcon={<PictureAsPdfOutlined />} variant="contained" onClick={() => window.print()}>
              In vé / PDF
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}

export default function MyTicketsPage({
  embedded = false,
  recommendedEvents = [],
  onOpenEvent,
  onNavigateHome,
  onPayNow,
}) {
  const { t } = useLanguage();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [timeTab, setTimeTab] = useState('UPCOMING');
  const [qrTicket, setQrTicket] = useState(null);
  const [qrEvent, setQrEvent] = useState(null);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    bookingApi
      .getMyBookings(activeTab)
      .then((data) => {
        if (!cancelled) setBookings(data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Không thể tải danh sách đơn hàng');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const visibleBookings = useMemo(() => {
    const now = new Date();
    return bookings.filter((b) => {
      if (!b.startDate) return timeTab === 'UPCOMING';
      const start = new Date(b.startDate);
      return timeTab === 'UPCOMING' ? start >= now : start < now;
    });
  }, [bookings, timeTab]);

  const handleViewTickets = async (booking) => {
    try {
      setLoading(true);
      const detail = await bookingApi.getBookingTickets(booking.bookingId);
      setQrEvent(detail);
      if (detail.tickets?.length > 0) {
        setQrTicket(detail.tickets.find((item) => item.qrPayload) || detail.tickets[0]);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải chi tiết vé');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadQr = async () => {
    if (!qrTicket?.qrPayload) return;
    try {
      const response = await fetch(
        `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrTicket.qrPayload)}`
      );
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ticket-${qrTicket.ticketId}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download QR:', err);
    }
  };

  const content = (
    <Box>
      {/* 4 Status Filter Pills */}
      <Grid container spacing={1.5} mb={2.5}>
        {TAB_CONFIG.map((pill) => {
          const active = activeTab === pill.key;
          return (
            <Grid key={pill.key} size={{ xs: 6, sm: 3 }}>
              <Button
                fullWidth
                size="small"
                onClick={() => setActiveTab(pill.key)}
                sx={{
                  borderRadius: '999px',
                  py: 0.75,
                  fontWeight: 700,
                  fontSize: 13,
                  bgcolor: active ? '#2dc275' : '#52525b',
                  color: '#fff',
                  '&:hover': { bgcolor: active ? '#24a863' : '#71717a' },
                }}
              >
                {pill.label}
              </Button>
            </Grid>
          );
        })}
      </Grid>

      {/* Upcoming / Past Sub-tabs */}
      <Stack direction="row" justifyContent="center" spacing={5} mb={3.5}>
        {[
          { key: 'UPCOMING', label: t.orderTabUpcoming },
          { key: 'PAST', label: t.orderTabPast },
        ].map((sub) => {
          const active = timeTab === sub.key;
          return (
            <Button
              key={sub.key}
              onClick={() => setTimeTab(sub.key)}
              sx={{
                color: active ? '#fff' : '#71717a',
                fontWeight: active ? 700 : 500,
                fontSize: 13.5,
                borderRadius: 0,
                borderBottom: '2px solid',
                borderColor: active ? '#2dc275' : 'transparent',
                pb: 0.75,
                '&:hover': { bgcolor: 'transparent', color: '#fff' },
              }}
            >
              {sub.label}
            </Button>
          );
        })}
      </Stack>

      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2.5 }}>
          {error}
        </Alert>
      )}

      {loading && visibleBookings.length === 0 ? (
        <Stack spacing={2} mb={5}>
          {[0, 1].map((i) => (
            <Skeleton key={i} variant="rectangular" height={140} sx={{ borderRadius: '14px', bgcolor: '#3f3f46' }} />
          ))}
        </Stack>
      ) : visibleBookings.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 5, mb: 5 }}>
          <Box
            sx={{
              width: 140,
              height: 140,
              borderRadius: '50%',
              mx: 'auto',
              mb: 2.5,
              background: 'linear-gradient(180deg, #f59e0b 0%, #ea580c 55%, #334155 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
            }}
          >
            <ConfirmationNumberOutlined sx={{ fontSize: 56, color: '#fff' }} />
          </Box>
          <Typography variant="body2" color="#d4d4d8" mb={2.5}>
            {activeTab === 'ALL' ? t.noTicketsYet : 'Không có đơn hàng ở trạng thái này.'}
          </Typography>
          <Button
            variant="contained"
            onClick={onNavigateHome}
            sx={{
              bgcolor: '#2dc275',
              color: '#fff',
              fontWeight: 700,
              px: 3.5,
              py: 1,
              borderRadius: '8px',
              '&:hover': { bgcolor: '#24a863' },
            }}
          >
            {t.buyTicketsNow}
          </Button>
        </Box>
      ) : (
        <Stack spacing={1.75} mb={6}>
          {visibleBookings.map((booking) => (
            <BookingCard
              key={booking.bookingId}
              booking={booking}
              nowMs={nowMs}
              onViewTickets={handleViewTickets}
              onPayNow={onPayNow}
            />
          ))}
        </Stack>
      )}

      {/* "Có thể bạn cũng thích" Recommended Events */}
      {recommendedEvents.length > 0 && (
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color="#fff" textAlign="center" mb={2.5}>
            {t.youMayAlsoLike}
          </Typography>

          <Grid container spacing={2} mb={3.5}>
            {recommendedEvents.slice(0, 8).map((ev) => (
              <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                <Card
                  onClick={() => onOpenEvent?.(ev)}
                  sx={{
                    bgcolor: 'transparent',
                    border: 'none',
                    boxShadow: 'none',
                    cursor: 'pointer',
                    '&:hover img': { transform: 'scale(1.03)' },
                  }}
                >
                  <Box sx={{ borderRadius: '10px', overflow: 'hidden', aspectRatio: '16 / 9', mb: 1, bgcolor: '#18181b' }}>
                    <CardMedia
                      component="img"
                      image={ev.image}
                      alt={ev.title}
                      sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.25s ease' }}
                    />
                  </Box>
                  <Typography
                    fontWeight={700}
                    fontSize={13}
                    color="#fff"
                    lineHeight={1.35}
                    mb={0.5}
                    sx={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      minHeight: 35,
                    }}
                  >
                    {ev.title}
                  </Typography>
                  <Typography fontWeight={700} fontSize={12.5} color="#2dc275" mb={0.5}>
                    {t.fromPrice} {formatVnd(ev.priceFrom)}
                  </Typography>
                  <Stack direction="row" spacing={0.5} alignItems="center" color="#a1a1aa">
                    <LocationOnOutlined sx={{ fontSize: 12 }} />
                    <Typography variant="caption" color="#a1a1aa" noWrap>
                      {ev.city} · {ev.shortDate}
                    </Typography>
                  </Stack>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ textAlign: 'center' }}>
            <Button
              variant="contained"
              onClick={onNavigateHome}
              sx={{
                bgcolor: '#2dc275',
                color: '#fff',
                fontWeight: 700,
                borderRadius: '999px',
                px: 3.5,
                '&:hover': { bgcolor: '#24a863' },
              }}
            >
              {t.seeMoreEvents}
            </Button>
          </Box>
        </Box>
      )}

      {qrTicket && (
        <TicketQrModal
          ticket={qrTicket}
          event={qrEvent}
          onClose={() => {
            setQrTicket(null);
            setQrEvent(null);
          }}
          onDownload={handleDownloadQr}
        />
      )}
    </Box>
  );

  if (embedded) return content;

  return (
    <Box sx={{ bgcolor: '#27272a', color: '#fff', flex: 1, py: 4 }}>
      <Container maxWidth="lg">{content}</Container>
    </Box>
  );
}
