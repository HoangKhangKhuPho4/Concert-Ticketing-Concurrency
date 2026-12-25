import {
  Alert,
  Box,
  Button,
  Card,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const PAYMENT_LABELS = {
  momo: 'Ví MoMo',
  zalopay: 'ZaloPay / VietQR',
  card: 'Thẻ ATM nội địa / Visa / Mastercard',
  mock: 'Thanh toán mô phỏng (không thu tiền thật)',
};

export default function BookingSuccessPage({
  confirmation,
  onGoHome,
  onViewQrTickets,
}) {
  const { t } = useLanguage();
  const {
    orderCode,
    event,
    items = [],
    tierLabel,
    quantity,
    finalTotal,
    paymentMethod,
    recipient,
  } = confirmation;

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        py: { xs: 3, md: 6 },
      }}
    >
      <Card
        sx={{
          width: '100%',
          maxWidth: 500,
          p: { xs: 3, sm: 4 },
          borderRadius: '16px',
          textAlign: 'center',
        }}
      >
        {/* Success Icon */}
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            bgcolor: '#ecfdf5',
            color: '#065f46',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 2,
          }}
        >
          <CheckCircleIcon sx={{ fontSize: 30 }} />
        </Box>

        <Typography variant="h5" fontWeight={800} mb={0.75}>
          {t.bookingSuccessTitle}
        </Typography>
        {confirmation.isMock && (
          <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
            Đơn đã được backend xác nhận trong chế độ demo. Không có khoản tiền thật nào được thu.
          </Alert>
        )}
        <Typography variant="body2" color="text.secondary" mb={3}>
          {t.bookingSuccessSub}{' '}
          <Box component="strong" color="text.primary">
            {recipient.email}
          </Box>
        </Typography>

        {/* Order Summary Box */}
        <Paper
          variant="outlined"
          sx={{
            p: 2.25,
            borderRadius: '12px',
            bgcolor: '#f8fafc',
            textAlign: 'left',
            mb: 3,
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={1.5}
          >
            <Typography variant="caption" color="text.secondary">
              {t.orderCode}
            </Typography>
            <Typography
              variant="body2"
              fontWeight={700}
              sx={{ fontFamily: 'monospace' }}
            >
              {orderCode}
            </Typography>
          </Stack>

          <Divider sx={{ mb: 1.5 }} />

          <Typography fontWeight={800} fontSize={15} mb={0.4}>
            {event.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
            {event.dateDisplay} · {event.venue}
          </Typography>

          <Divider sx={{ mb: 1.5 }} />

          <Stack spacing={1}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                {t.tierAndSeats}
              </Typography>
              {items.length > 0 ? (
                <Stack spacing={0.4}>
                  {items.map(({ tier, quantity: itemQuantity, seatIds = [] }) => (
                    <Stack key={tier.id} direction="row" justifyContent="space-between" gap={2}>
                      <Box>
                        <Typography variant="caption" fontWeight={700}>
                          {itemQuantity}x {tier.name}
                        </Typography>
                        {seatIds.length > 0 && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {seatIds.join(', ')}
                          </Typography>
                        )}
                      </Box>
                      <Typography variant="caption" fontWeight={600} textAlign="right">
                        {formatVnd(tier.price * itemQuantity)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography variant="caption" fontWeight={700} textAlign="right">
                  {quantity}x {tierLabel}
                </Typography>
              )}
            </Box>

            <Stack direction="row" justifyContent="space-between" gap={2}>
              <Typography variant="caption" color="text.secondary">
                {t.paymentMethodLabel}
              </Typography>
              <Typography variant="caption" fontWeight={600} textAlign="right">
                {PAYMENT_LABELS[paymentMethod] || paymentMethod}
              </Typography>
            </Stack>

            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              pt={0.5}
            >
              <Typography variant="caption" color="text.secondary">
                {t.totalPaid}
              </Typography>
              <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                {formatVnd(finalTotal)}
              </Typography>
            </Stack>
          </Stack>
        </Paper>

        {/* Action Buttons */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button
            variant="outlined"
            fullWidth
            onClick={onGoHome}
            sx={{
              py: 1.15,
              borderColor: 'divider',
              color: 'text.primary',
              bgcolor: 'background.paper',
            }}
          >
            {t.backHome}
          </Button>
          <Button
            variant="contained"
            fullWidth
            startIcon={<QrCode2Icon />}
            onClick={onViewQrTickets}
            sx={{ py: 1.15 }}
          >
            {t.viewQrTickets}
          </Button>
        </Stack>
      </Card>
    </Box>
  );
}
