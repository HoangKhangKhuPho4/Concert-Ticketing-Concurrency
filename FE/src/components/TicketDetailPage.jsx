import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Divider,
  Grid2 as Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import { QRCodeSVG } from 'qrcode.react';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const PAYMENT_LABELS = {
  momo: 'Ví MoMo',
  zalopay: 'ZaloPay / VietQR',
  card: 'Thẻ ATM / Visa / Mastercard',
};

function getTicketEntries(ticket) {
  if (ticket.qrTickets?.length) return ticket.qrTickets;

  const items = ticket.items?.length
    ? ticket.items
    : [
        {
          tier: { id: 'legacy', name: ticket.tierName || 'General Admission', price: 0 },
          quantity: ticket.quantity || 1,
          seatIds: [],
        },
      ];

  return items.flatMap((item) =>
    Array.from({ length: item.quantity || 1 }, (_, index) => {
      const seatCode = item.seatIds?.[index] || null;
      const reference =
        ticket.orderCode || `TFL-DEMO-${ticket.id || 'TICKET'}`;
      const suffix = String(index + 1).padStart(2, '0');
      return {
        id: `${item.tier.id}-${suffix}`,
        tierName: item.tier.name,
        seatCode,
        price: item.tier.price || 0,
        status: ticket.statusLabel,
        qrValue: `${reference}-${item.tier.id}-${suffix}`,
      };
    })
  );
}

export default function TicketDetailPage({ ticket, onBack }) {
  const { t } = useLanguage();
  const ticketEntries = getTicketEntries(ticket);
  const paidAt = ticket.paidAt
    ? new Date(ticket.paidAt)
    : null;
  const paidAtLabel =
    paidAt && !Number.isNaN(paidAt.getTime())
      ? new Intl.DateTimeFormat(undefined, {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(paidAt)
      : t.notAvailable;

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

        <Alert severity="warning" sx={{ mb: 2.5 }}>
          {t.demoQrWarning}
        </Alert>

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
                {ticket.eventTitle}
              </Typography>
            </Box>
            <Chip
              icon={<ConfirmationNumberOutlinedIcon />}
              label={ticket.statusLabel || t.ticketStatusPaid}
              color="success"
              variant="outlined"
            />
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.eventDateLabel} value={ticket.eventDate || t.notAvailable} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.eventVenueLabel} value={ticket.venue || t.notAvailable} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField label={t.orderCode} value={ticket.orderCode || t.notAvailable} />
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
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <Typography variant="overline" color="text.secondary">
                    {t.ticketNumber} {index + 1}
                  </Typography>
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
                      value={entry.qrValue}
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
              <DetailField
                label={t.invoiceNumber}
                value={ticket.orderCode || t.notAvailable}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField
                label={t.paymentMethodLabel}
                value={PAYMENT_LABELS[ticket.paymentMethod] || ticket.paymentMethod || t.notAvailable}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField
                label={t.invoiceRecipient}
                value={ticket.recipientName || t.notAvailable}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailField
                label={t.invoiceEmail}
                value={ticket.recipientEmail || t.notAvailable}
              />
            </Grid>
          </Grid>
          <Divider sx={{ mb: 1.5 }} />
          <Stack spacing={1}>
            <InvoiceRow
              label={t.ticketSubtotal}
              value={formatVnd(ticket.subtotal ?? ticket.total)}
            />
            {ticket.serviceFee > 0 && (
              <InvoiceRow
                label={t.serviceFee}
                value={formatVnd(ticket.serviceFee)}
              />
            )}
            {ticket.discount > 0 && (
              <InvoiceRow
                label={`${t.discount}${ticket.voucherCode ? ` (${ticket.voucherCode})` : ''}`}
                value={`-${formatVnd(ticket.discount)}`}
                color="success.main"
              />
            )}
            <Divider />
            <InvoiceRow
              label={t.totalPaid}
              value={formatVnd(ticket.total)}
              strong
            />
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
