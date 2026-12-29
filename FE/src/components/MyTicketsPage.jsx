import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Divider,
  Grid2 as Grid,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
  Skeleton,
} from '@mui/material';
import { QRCodeSVG } from 'qrcode.react';
import {
  ConfirmationNumberOutlined,
  EventSeatOutlined,
  CalendarTodayOutlined,
  LocationOnOutlined,
  ReceiptLongOutlined,
  ExpandLessOutlined,
  DownloadOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  ScheduleOutlined,
  CancelOutlined,
  PictureAsPdfOutlined,
} from '@mui/icons-material';
import { formatVnd } from '../data/events';
import { bookingApi } from '../api/booking';

const STATUS_CONFIG = {
  PAID: { label: 'Đã thanh toán', color: 'success', icon: CheckCircleOutlined },
  HOLDING: { label: 'Đang giữ chỗ', color: 'warning', icon: ScheduleOutlined },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', color: 'info', icon: ReceiptLongOutlined },
  EXPIRED: { label: 'Đã hết hạn', color: 'error', icon: CancelOutlined },
  CANCELLED: { label: 'Đã hủy', color: 'default', icon: CancelOutlined },
};

const TAB_CONFIG = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PAID', label: 'Đã thanh toán (Vé của tôi)' },
  { key: 'PENDING', label: 'Chờ thanh toán' },
  { key: 'EXPIRED', label: 'Đã hủy / Hết hạn' },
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
  const statusConfig = STATUS_CONFIG[booking.bookingStatus] || { label: booking.bookingStatus, color: 'default' };
  const eventDate = booking.startDate ? new Date(booking.startDate) : null;
  const dateDisplay = eventDate
    ? eventDate.toLocaleString('vi-VN', { dateStyle: 'full', timeStyle: 'short' })
    : '';
  const isExpired = ['EXPIRED', 'CANCELLED'].includes(booking.bookingStatus);
  const isPendingHold = ['HOLDING', 'PENDING_PAYMENT'].includes(booking.bookingStatus);
  const remainingLabel = isPendingHold ? formatRemainingCountdown(booking.expiresAt, nowMs) : null;
  const canPay = isPendingHold && Boolean(remainingLabel);

  return (
    <Card sx={{ mb: 2, borderRadius: '16px', overflow: 'hidden', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: 3 } }}>
      <Grid container sx={{ minHeight: 160 }}>
        <Grid item xs={12} sm={3} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'grey.100', position: 'relative' }}>
          {booking.eventImageUrl ? (
            <Box component="img" src={booking.eventImageUrl} alt={booking.eventTitle} sx={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 160, maxHeight: 200 }} />
          ) : (
            <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'grey.400' }}>
              <ConfirmationNumberOutlined fontSize="large" />
            </Box>
          )}
        </Grid>
        <Grid item xs={12} sm={9} sx={{ p: 2, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ gap: 1 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h6" fontWeight={700} noWrap sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {booking.eventTitle}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <LocationOnOutlined fontSize="small" /> {booking.venueName}, {booking.city}
                </Typography>
              </Box>
              <Chip
                label={statusConfig.label}
                color={statusConfig.color}
                size="small"
                variant="outlined"
              />
            </Stack>
            <Divider sx={{ my: 1.5 }} />
            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <CalendarTodayOutlined fontSize="small" color="text.secondary" />
                <Typography variant="body2">{dateDisplay}</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <ConfirmationNumberOutlined fontSize="small" color="text.secondary" />
                <Typography variant="body2">{booking.numberOfTickets} vé</Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <ReceiptLongOutlined fontSize="small" color="text.secondary" />
                <Typography variant="body2" fontWeight={600} color="primary.main">
                  {formatVnd(booking.totalAmount)}
                </Typography>
              </Box>
            </Stack>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', pt: 1 }}>
            {booking.bookingStatus === 'PAID' && (
              <Button
                startIcon={<EventSeatOutlined />}
                variant="contained"
                color="primary"
                onClick={() => onViewTickets(booking)}
                size="small"
              >
                Xem vé QR
              </Button>
            )}
            {canPay && (
              <>
                <Chip
                  icon={<ScheduleOutlined />}
                  label={`Còn lại ${remainingLabel}`}
                  color="warning"
                  size="small"
                  variant="outlined"
                />
                <Button
                  startIcon={<ReceiptLongOutlined />}
                  variant="contained"
                  color="warning"
                  onClick={() => onPayNow(booking)}
                  size="small"
                >
                  Tiếp tục thanh toán
                </Button>
              </>
            )}
            {isExpired && (
              <Button
                startIcon={<CancelOutlined />}
                variant="text"
                color="default"
                disabled
                size="small"
              >
                {booking.bookingStatus === 'CANCELLED' ? 'Đã hủy' : 'Hết hạn'}
              </Button>
            )}
          </Box>
        </Grid>
      </Grid>
    </Card>
  );
}

function TicketQrModal({ ticket, event, onClose, onDownload }) {
  if (!ticket.qrPayload) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        bgcolor: 'rgba(0,0,0,0.7)',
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
        <IconButton
          onClick={onClose}
          sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
        >
          <ExpandLessOutlined />
        </IconButton>

        <Stack spacing={2} alignItems="center" textAlign="center">
          <Box sx={{ p: 2, bgcolor: 'white', borderRadius: '16px', boxShadow: 1, minWidth: 280 }}>
            <QRCodeSVG
              value={ticket.qrPayload}
              size={220}
              level="H"
              includeMargin={true}
            />
          </Box>

          <Box>
            <Typography variant="h6" fontWeight={800} noWrap>
              {event?.eventTitle || 'Sự kiện'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {event?.venueName}, {event?.city}
            </Typography>
          </Box>

          <Card variant="outlined" sx={{ width: '100%', p: 2 }}>
            <Stack spacing={1.5} alignItems="stretch">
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
            <Button
              fullWidth
              startIcon={<DownloadOutlined />}
              variant="outlined"
              onClick={onDownload}
            >
              Tải QR (PNG)
            </Button>
            <Button
              fullWidth
              startIcon={<PictureAsPdfOutlined />}
              variant="contained"
              onClick={() => window.print()}
            >
              In vé / PDF
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}

export default function MyTicketsPage({ onNavigateHome, onPayNow }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [qrTicket, setQrTicket] = useState(null);
  const [qrEvent, setQrEvent] = useState(null);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingApi.getMyBookings(activeTab);
      // Normalize SUCCESS to PAID for robust UI rendering
      const normalized = (data || []).map(b => ({
        ...b,
        bookingStatus: b.bookingStatus === 'SUCCESS' ? 'PAID' : b.bookingStatus
      }));
      setBookings(normalized);
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [activeTab]);

  const handleViewTickets = async (booking) => {
    try {
      setLoading(true);
      const detail = await bookingApi.getBookingTickets(booking.bookingId);
      setSelectedBooking(booking);
      setQrEvent(detail);
      if (detail.tickets?.length > 0) {
        setQrTicket(detail.tickets.find(t => t.qrPayload) || detail.tickets[0]);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải chi tiết vé');
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = (booking) => {
    onPayNow?.(booking);
  };

  const handleDownloadQr = async () => {
    if (!qrTicket?.qrPayload) return;
    try {
      const response = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(qrTicket.qrPayload)}`);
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

  if (loading && bookings.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <Grid container spacing={2}>
            {[...Array(4)].map((_, i) => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Skeleton variant="rectangular" height={220} sx={{ borderRadius: '16px' }} />
              </Grid>
            ))}
          </Grid>
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="primary.main">
              Vé của tôi
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Quản lý và xem các vé điện tử đã mua tại TicketFlow
            </Typography>
          </Box>
          <Button
            startIcon={<EventSeatOutlined />}
            variant="contained"
            color="primary"
            onClick={onNavigateHome}
          >
            Khám phá sự kiện
          </Button>
        </Stack>

        {error && (
          <Alert severity="error" onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {TAB_CONFIG.map((tab) => (
            <Tab
              key={tab.key}
              label={tab.label}
              value={tab.key}
              sx={{ fontWeight: 600, textTransform: 'none', fontSize: 14 }}
            />
          ))}
        </Tabs>

        {bookings.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: '16px' }}>
            <EventSeatOutlined sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              Chưa có đơn hàng nào
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              {activeTab === 'ALL'
                ? 'Bạn chưa đặt vé sự kiện nào. Hãy khám phá và mua vé ngay hôm nay!'
                : `Không có đơn hàng ở trạng thái này.`}
            </Typography>
            <Button
              startIcon={<EventSeatOutlined />}
              variant="contained"
              color="primary"
              size="large"
              onClick={onNavigateHome}
              sx={{ mt: 2 }}
            >
              Khám phá sự kiện
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {bookings.map((booking) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={booking.bookingId}>
                <BookingCard
                  booking={booking}
                  nowMs={nowMs}
                  onViewTickets={handleViewTickets}
                  onPayNow={handlePayNow}
                />
              </Grid>
            ))}
          </Grid>
        )}

        {qrTicket && qrEvent && (
          <TicketQrModal
            ticket={qrTicket}
            event={qrEvent}
            onClose={() => { setQrTicket(null); setQrEvent(null); }}
            onDownload={handleDownloadQr}
          />
        )}
      </Stack>
    </Container>
  );
}