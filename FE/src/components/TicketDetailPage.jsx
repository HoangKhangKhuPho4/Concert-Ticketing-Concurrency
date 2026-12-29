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
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { QRCodeSVG } from 'qrcode.react';
import { bookingApi } from '../api/booking';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const PAYMENT_LABELS = {
  momo: 'Ví MoMo',
  zalopay: 'ZaloPay / VietQR',
  card: 'Thẻ ATM / Visa / Mastercard',
  stripe: 'Stripe International Payment',
  mock: 'Thanh toán mô phỏng',
};

const BOOKING_STATUS_LABELS = {
  PAID: { label: 'Đã thanh toán', color: 'success' },
  HOLDING: { label: 'Đang giữ chỗ', color: 'warning' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', color: 'warning' },
  CANCELLED: { label: 'Đã hủy', color: 'default' },
  EXPIRED: { label: 'Đã hết hạn', color: 'error' },
};

function formatDateTime(value, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function buildTicketEntries(ticket, detail, statusLabel) {
  if (detail?.tickets?.length) {
    return detail.tickets.map((item) => ({
      id: item.ticketId,
      tierName: item.ticketType || 'General Admission',
      seatCode: item.seatCode,
      price: Number(item.price || 0),
      availabilityStatus: item.availabilityStatus,
      qrValue: item.qrPayload || null,
      isBackendQr: Boolean(item.qrPayload),
    }));
  }
  if (ticket.qrTickets?.length) {
    return ticket.qrTickets.map((entry) => ({ ...entry, isBackendQr: false }));
  }

  const items = ticket.items?.length
    ? ticket.items
    : [
        {
          tier: { id: 'legacy', name: ticket.tierName || 'General Admission', price: 0 },
          quantity: ticket.quantity || ticket.numberOfTickets || 1,
          seatIds: [],
        },
      ];

  return items.flatMap((item) =>
    Array.from({ length: item.quantity || 1 }, (_, index) => {
      const seatCode = item.seatIds?.[index] || null;
      const reference = ticket.orderCode || (ticket.bookingId ? `#TFL-${ticket.bookingId}` : 'TFL-DEMO');
      const suffix = String(index + 1).padStart(2, '0');
      return {
        id: `${item.tier.id}-${suffix}`,
        tierName: item.tier.name,
        seatCode,
        price: Number(item.tier.price || 0),
        status: statusLabel,
        qrValue: `${reference}-${item.tier.id}-${suffix}`,
        isBackendQr: false,
      };
    })
  );
}

export default function TicketDetailPage({ ticket, profile, onBack }) {
  const { t } = useLanguage();
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (!ticket?.bookingId) return;
    let cancelled = false;
    setLoadingDetail(true);
    bookingApi
      .getBookingTickets(ticket.bookingId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch(() => {
        // Fallback to summary fields already present on ticket
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ticket?.bookingId]);

  const bookingStatus = detail?.bookingStatus || ticket.bookingStatus || (ticket.statusLabel ? 'PAID' : null);
  const statusMeta = BOOKING_STATUS_LABELS[bookingStatus] || {
    label: ticket.statusLabel || t.ticketStatusPaid,
    color: 'success',
  };
  const orderCode =
    ticket.orderCode ||
    (detail?.bookingId || ticket.bookingId ? `#TFL-${detail?.bookingId || ticket.bookingId}` : t.notAvailable);
  const eventTitle = detail?.eventTitle || ticket.eventTitle;
  const eventDateLabel = formatDateTime(detail?.startDate || ticket.startDate, ticket.eventDate || t.notAvailable);
  const venueLabel =
    [detail?.venueName || ticket.venueName, detail?.city || ticket.city].filter(Boolean).join(', ') ||
    ticket.venue ||
    t.notAvailable;
  const paidAtLabel = formatDateTime(ticket.paidAt || detail?.bookingDate || ticket.bookingDate, t.notAvailable);
  const totalAmount = Number(detail?.totalAmount ?? ticket.totalAmount ?? ticket.total ?? ticket.finalTotal ?? 0);
  const subtotalAmount = Number(ticket.subtotal ?? totalAmount);
  const recipientName = ticket.recipientName || profile?.fullName || t.notAvailable;
  const recipientEmail = ticket.recipientEmail || profile?.email || t.notAvailable;
  const paymentMethodLabel =
    PAYMENT_LABELS[ticket.paymentMethod] ||
    ticket.paymentMethod ||
    (bookingStatus === 'PAID' ? 'Thanh toán trực tuyến' : t.notAvailable);

  const ticketEntries = buildTicketEntries(ticket, detail, statusMeta.label);
  const hasRealBackendQr = ticketEntries.some((entry) => entry.isBackendQr);

  return (
    <Box sx={{ bgcolor: '#f4f6f8', minHeight: '100%', py: { xs: 2, sm: 3 } }}>
      <Container maxWidth="md">
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          gap={1}
          mb={2.5}
          sx={{ '@media print': { display: 'none' } }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={onBack}
            sx={{ fontWeight: 700 }}
          >
            {t.backToTickets}
          </Button>
          <Button
            startIcon={<PrintOutlinedIcon />}
            variant="outlined"
            onClick={() => window.print()}
            sx={{ whiteSpace: 'nowrap' }}
          >
            {t.printInvoice}
          </Button>
        </Stack>

        {loadingDetail && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

        {!loadingDetail && !hasRealBackendQr && bookingStatus !== 'PAID' && (
          <Alert severity="info" sx={{ mb: 2.5 }}>
            Đơn hàng chưa hoàn tất thanh toán nên mã QR check-in chưa được phát hành.
          </Alert>
        )}

        {!loadingDetail && !hasRealBackendQr && bookingStatus === 'PAID' && (
          <Alert severity="warning" sx={{ mb: 2.5 }}>
            {t.demoQrWarning}
          </Alert>
        )}

        <Card sx={{ p: { xs: 2, sm: 3 }, borderRadius: '16px', mb: 2.5 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            gap={1.5}
          >
            <Box>
              <Typography variant="overline" color="text.secondary">
                {t.ticketDetailTitle}
              </Typography>
              <Typography variant="h5" fontWeight={800}>
                {eventTitle}
              </Typography>
            </Box>
            <Chip
              icon={<ConfirmationNumberOutlinedIcon />}
              label={statusMeta.label}
              color={statusMeta.color}
              variant="outlined"
            />
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.eventDateLabel} value={eventDateLabel} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.eventVenueLabel} value={venueLabel} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.orderCode} value={orderCode} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.transactionTime} value={paidAtLabel} />
            </Grid>
          </Grid>
        </Card>

        <Typography variant="h6" fontWeight={800} mb={1.5}>
          {t.yourTicketQrCodes}
        </Typography>
        <Stack spacing={2} mb={3}>
          {ticketEntries.map((entry, index) => (
            <Card
              key={entry.id}
              sx={{
                p: { xs: 2, sm: 2.5 },
                borderRadius: '14px',
                breakInside: 'avoid',
              }}
            >
              <Grid container spacing={2.5} alignItems="center">
                <Grid size={{ xs: 12, sm: 4 }} sx={{ textAlign: 'center' }}>
                  {entry.qrValue ? (
                    <Paper
                      variant="outlined"
                      sx={{
                        display: 'inline-flex',
                        p: 1.25,
                        bgcolor: '#fff',
                        borderRadius: '10px',
                      }}
                    >
                      <QRCodeSVG
                        value={entry.qrValue}
                        size={176}
                        level="M"
                        includeMargin
                        title={`${t.ticketQrLabel} ${index + 1}`}
                      />
                    </Paper>
                  ) : (
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 3,
                        bgcolor: '#f8fafc',
                        borderRadius: '10px',
                        color: 'text.secondary',
                      }}
                    >
                      <Typography variant="caption" fontWeight={600}>
                        Chưa phát hành QR
                      </Typography>
                    </Paper>
                  )}
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                    <Typography variant="overline" color="text.secondary">
                      {t.ticketNumber} {index + 1}
                    </Typography>
                    {entry.availabilityStatus && (
                      <Chip
                        size="small"
                        label={
                          entry.availabilityStatus === 'CHECKED_IN'
                            ? 'Đã sử dụng'
                            : entry.availabilityStatus === 'SOLD'
                              ? 'Sẵn sàng sử dụng'
                              : entry.availabilityStatus
                        }
                        color={entry.availabilityStatus === 'SOLD' ? 'success' : 'default'}
                        variant="outlined"
                      />
                    )}
                  </Stack>
                  <Typography variant="h6" fontWeight={800}>
                    {entry.tierName}
                  </Typography>
                  <Stack spacing={0.75} mt={1}>
                    <DetailField
                      label={t.seatLabel}
                      value={entry.seatCode || t.generalAdmission}
                    />
                    <DetailField
                      label={t.ticketCode}
                      value={entry.qrValue || `#${entry.id}`}
                      monospace
                    />
                    <DetailField
                      label={t.ticketPrice}
                      value={
                        entry.price > 0
                          ? formatVnd(entry.price)
                          : t.includedInOrder
                      }
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>
                    {t.presentQrAtEntrance}
                  </Typography>
                </Grid>
              </Grid>
            </Card>
          ))}
        </Stack>

        <Card sx={{ p: { xs: 2, sm: 3 }, borderRadius: '16px' }}>
          <Typography variant="h6" fontWeight={800} mb={2}>
            {t.invoiceSummary}
          </Typography>
          <Grid container spacing={2} mb={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.invoiceNumber} value={orderCode} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.paymentMethodLabel} value={paymentMethodLabel} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.invoiceRecipient} value={recipientName} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.invoiceEmail} value={recipientEmail} />
            </Grid>
          </Grid>
          <Divider sx={{ mb: 1.5 }} />
          <Stack spacing={1}>
            <InvoiceRow label={t.ticketSubtotal} value={formatVnd(subtotalAmount)} />
            {ticket.serviceFee > 0 && (
              <InvoiceRow label={t.serviceFee} value={formatVnd(ticket.serviceFee)} />
            )}
            {ticket.discount > 0 && (
              <InvoiceRow
                label={`${t.discount}${ticket.voucherCode ? ` (${ticket.voucherCode})` : ''}`}
                value={`-${formatVnd(ticket.discount)}`}
                color="success.main"
              />
            )}
            <Divider />
            <InvoiceRow label={t.totalPaid} value={formatVnd(totalAmount)} strong />
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block" mt={2}>
            {t.invoiceDisclaimer}
          </Typography>
        </Card>
      </Container>
    </Box>
  );
}

function DetailField({ label, value, monospace = false }) {
  return (
    <Stack direction="row" spacing={1} alignItems="baseline">
      <Typography variant="caption" color="text.secondary" minWidth={105}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        fontWeight={600}
        sx={monospace ? { fontFamily: 'monospace', overflowWrap: 'anywhere' } : undefined}
      >
        {value}
      </Typography>
    </Stack>
  );
}

function InvoiceRow({ label, value, strong = false, color }) {
  return (
    <Stack direction="row" justifyContent="space-between" gap={2}>
      <Typography
        variant={strong ? 'subtitle1' : 'body2'}
        fontWeight={strong ? 800 : 400}
        color={color || 'text.secondary'}
      >
        {label}
      </Typography>
      <Typography
        variant={strong ? 'subtitle1' : 'body2'}
        fontWeight={strong ? 800 : 600}
        color={color || 'text.primary'}
      >
        {value}
      </Typography>
    </Stack>
  );
}
