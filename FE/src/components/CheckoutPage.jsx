import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Grid2 as Grid,
  IconButton,
  InputAdornment,
  Paper,
  Radio,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import QrCode2OutlinedIcon from '@mui/icons-material/QrCode2Outlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const PAYMENT_METHODS = [
  {
    id: 'momo',
    title: 'Ví MoMo',
    subtitle: 'Giảm thêm 100.000đ qua mã TFMOMO100',
    icon: <AccountBalanceWalletOutlinedIcon />,
  },
  {
    id: 'zalopay',
    title: 'ZaloPay / VietQR',
    subtitle: 'Chuyển khoản nhanh 24/7 không mất phí',
    icon: <QrCode2OutlinedIcon />,
  },
  {
    id: 'card',
    title: 'Thẻ ATM nội địa / Visa / Mastercard',
    subtitle: 'Hỗ trợ Napas và thẻ quốc tế',
    icon: <CreditCardOutlinedIcon />,
  },
];

const VOUCHERS = {
  TFMOMO100: 100000,
  TICKETFLOW50: 50000,
};

const SERVICE_FEE = 35000;

const formatCountdown = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function CheckoutPage({
  checkoutData,
  onBack,
  onCompletePayment,
  onNotify,
}) {
  const { t } = useLanguage();
  const { event, tierLabel, quantity, total, items = [], initialSeconds = 492 } =
    checkoutData;

  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [fullName, setFullName] = useState('Nguyễn Minh Anh');
  const [email, setEmail] = useState(
    checkoutData.bookingQuestions?.email || 'minhanh.nguyen@gmail.com'
  );
  const [phone, setPhone] = useState(
    checkoutData.bookingQuestions?.phone || '0912 345 678'
  );
  const [paymentMethod, setPaymentMethod] = useState(
    checkoutData.bookingId ? 'mock' : 'momo'
  );
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState({
    code: 'TFMOMO100',
    discount: 100000,
  });
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const discount = checkoutData.bookingId
    ? 0
    : appliedVoucher
    ? appliedVoucher.discount
    : 0;
  const serviceFee = checkoutData.bookingId ? 0 : SERVICE_FEE;
  const finalTotal = checkoutData.bookingId
    ? Number(checkoutData.paymentAttempt?.amount ?? checkoutData.bookingTotal ?? total)
    : Math.max(0, total + serviceFee - discount);

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    if (VOUCHERS[code]) {
      setAppliedVoucher({ code, discount: VOUCHERS[code] });
      setVoucherInput('');
      onNotify?.(`Đã áp dụng mã ưu đãi ${code} (-${formatVnd(VOUCHERS[code])})`);
    } else {
      onNotify?.('Mã ưu đãi không hợp lệ hoặc đã hết hạn.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      onNotify?.('Vui lòng điền đầy đủ thông tin người nhận vé.');
      return;
    }
    setPaying(true);
    setPaymentError('');
    try {
      await onCompletePayment({
        ...checkoutData,
        finalTotal,
        paymentMethod,
        recipient: {
          fullName,
          email,
          phone,
          birthDate: checkoutData.bookingQuestions?.birthDate || '',
          lineId: checkoutData.bookingQuestions?.lineId || '',
        },
        voucherCode: checkoutData.bookingId ? null : appliedVoucher?.code || null,
        subtotal: total,
        serviceFee,
        discount,
      });
    } catch (error) {
      setPaymentError(error.message || 'Không thể xác nhận thanh toán.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {/* Top Sub-Header */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        pb={2.25}
        mb={3}
        sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Stack direction="row" spacing={1.75} alignItems="center">
          <IconButton
            onClick={onBack}
            aria-label="Quay lại"
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '8px',
              bgcolor: 'background.paper',
              width: 36,
              height: 36,
            }}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <Typography variant="subtitle1" fontWeight={800}>
            {t.checkoutTitle}
          </Typography>
        </Stack>

        <Chip
          icon={<AccessTimeIcon sx={{ fontSize: 16, color: '#b91c3b !important' }} />}
          label={`${t.holdTimer}: ${formatCountdown(secondsLeft)}`}
          sx={{
            bgcolor: '#fff1f2',
            color: '#b91c3b',
            fontWeight: 700,
            borderRadius: '8px',
            px: 0.75,
          }}
        />
      </Stack>

      {/* Main 2-Column Layout */}
      {checkoutData.bookingId && (
        <Alert severity="info" sx={{ mb: 2 }}>
          MVP đang dùng thanh toán mô phỏng; không thu tiền thật. Tổng tiền lấy từ backend.
        </Alert>
      )}
      {paymentError && <Alert severity="error" sx={{ mb: 2 }}>{paymentError}</Alert>}
      <Grid container spacing={3} alignItems="flex-start">
        {/* Left: Recipient Info & Payment Method */}
        <Grid size={{ xs: 12, md: 7.5 }}>
          <Stack spacing={2.5}>
            {/* Recipient Info Card */}
            <Card sx={{ p: 3, borderRadius: '16px' }}>
              <Typography variant="subtitle1" fontWeight={800} mb={2}>
                {t.recipientInfo}
              </Typography>

              <Stack spacing={2}>
                <Box>
                  <Typography
                    variant="caption"
                    fontWeight={600}
                    color="text.secondary"
                    display="block"
                    mb={0.75}
                  >
                    {t.fullName}
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nhập họ và tên"
                    required
                  />
                </Box>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      fontWeight={600}
                      color="text.secondary"
                      display="block"
                      mb={0.75}
                    >
                      {t.emailQr}
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <MailOutlineIcon fontSize="small" sx={{ color: '#64748b' }} />
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography
                      variant="caption"
                      fontWeight={600}
                      color="text.secondary"
                      display="block"
                      mb={0.75}
                    >
                      {t.phone}
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <PhoneOutlinedIcon fontSize="small" sx={{ color: '#64748b' }} />
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  </Grid>
                </Grid>
              </Stack>
            </Card>

            {/* Payment Methods Card */}
            <Card sx={{ p: 3, borderRadius: '16px' }}>
              <Typography variant="subtitle1" fontWeight={800} mb={2}>
                {t.paymentMethods}
              </Typography>

              <Stack spacing={1.25}>
                {(checkoutData.bookingId
                  ? [
                      {
                        id: 'mock',
                        title: 'Thanh toán mô phỏng',
                        subtitle: 'Xác nhận demo phía backend · không trừ tiền',
                        icon: <AccountBalanceWalletOutlinedIcon />,
                      },
                      {
                        id: 'stripe',
                        title: 'Stripe International Payment (Test Mode)',
                        subtitle: 'Cổng thanh toán quốc tế Visa / Mastercard',
                        icon: <CreditCardOutlinedIcon />,
                      },
                    ]
                  : PAYMENT_METHODS
                ).map((method) => {
                  const isSelected = paymentMethod === method.id;
                  return (
                    <Paper
                      key={method.id}
                      variant="outlined"
                      onClick={() => setPaymentMethod(method.id)}
                      sx={{
                        p: 1.75,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        borderWidth: isSelected ? 1.5 : 1,
                        borderColor: isSelected ? 'primary.main' : 'divider',
                        bgcolor: isSelected ? '#fffafa' : 'background.paper',
                        transition: 'border-color 0.15s ease',
                      }}
                    >
                      <Stack direction="row" spacing={1.75} alignItems="center">
                        <Box
                          sx={{
                            width: 38,
                            height: 38,
                            borderRadius: '10px',
                            bgcolor: isSelected ? 'primary.light' : '#f1f5f9',
                            color: isSelected ? 'primary.main' : 'text.secondary',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {method.icon}
                        </Box>
                        <Box>
                          <Typography fontWeight={700} fontSize={14}>
                            {method.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {method.subtitle}
                          </Typography>
                        </Box>
                      </Stack>

                      <Radio
                        checked={isSelected}
                        color="primary"
                        onChange={() => setPaymentMethod(method.id)}
                      />
                    </Paper>
                  );
                })}
              </Stack>
            </Card>
          </Stack>
        </Grid>

        {/* Right: Order Summary & Voucher */}
        <Grid size={{ xs: 12, md: 4.5 }}>
          <Card sx={{ p: 2.75, borderRadius: '16px' }}>
            <Typography variant="subtitle1" fontWeight={800} mb={0.5}>
              {event.title}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {event.dateDisplay} · {event.venueName}
            </Typography>
            {items.length > 0 ? (
              <Stack spacing={0.5} mt={1}>
                {items.map(({ tier, quantity: itemQuantity, total: itemTotal, seatIds = [] }) => (
                  <Stack
                    key={tier.id}
                    direction="row"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Box>
                      <Typography variant="caption" color="primary.main" fontWeight={600}>
                        {itemQuantity}x {tier.name}
                      </Typography>
                      {seatIds.length > 0 && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {seatIds.join(', ')}
                        </Typography>
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {formatVnd(itemTotal)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            ) : (
              <Typography
                variant="caption"
                color="primary.main"
                fontWeight={600}
                display="block"
                mt={0.75}
              >
                {quantity}x {tierLabel}
              </Typography>
            )}

            <Divider sx={{ my: 2 }} />

            {!checkoutData.bookingId && (
            <>
            {/* Voucher Section */}
            <Typography variant="caption" fontWeight={700} display="block" mb={1}>
              {t.voucherLabel}
            </Typography>
            <Stack direction="row" spacing={1} mb={1.25}>
              <TextField
                size="small"
                fullWidth
                placeholder={t.voucherPlaceholder}
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value)}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
              />
              <Button
                variant="contained"
                color="secondary"
                onClick={handleApplyVoucher}
                sx={{ px: 2, whiteSpace: 'nowrap', borderRadius: '8px' }}
              >
                {t.apply}
              </Button>
            </Stack>

            {appliedVoucher && (
              <Chip
                label={`${appliedVoucher.code} (-${formatVnd(appliedVoucher.discount)})`}
                size="small"
                onDelete={() => setAppliedVoucher(null)}
                sx={{
                  bgcolor: '#fff1f2',
                  color: '#b91c3b',
                  fontWeight: 600,
                  borderRadius: '6px',
                  mb: 0.5,
                  '& .MuiChip-deleteIcon': { color: '#b91c3b' },
                }}
              />
            )}

            <Divider sx={{ my: 2 }} />
            </>
            )}

            {/* Price Breakdown */}
            <Stack spacing={1} mb={2}>
              {!checkoutData.bookingId && (
              <>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  {t.ticketFee} ({quantity} {t.ticketsUnit})
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatVnd(total)}
                </Typography>
              </Stack>

              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  {t.serviceFee}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatVnd(SERVICE_FEE)}
                </Typography>
              </Stack>
              </>
              )}

              {!checkoutData.bookingId && appliedVoucher && (
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" sx={{ color: '#15803d' }}>
                    {t.discount} {appliedVoucher.code}
                  </Typography>
                  <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ color: '#15803d' }}
                  >
                    -{formatVnd(appliedVoucher.discount)}
                  </Typography>
                </Stack>
              )}
            </Stack>

            <Divider sx={{ mb: 2 }} />

            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              mb={2.25}
            >
              <Typography fontWeight={700}>{t.totalPayment}</Typography>
              <Typography variant="h6" fontWeight={800} color="primary.main">
                {formatVnd(finalTotal)}
              </Typography>
            </Stack>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={secondsLeft === 0 || paying}
              sx={{ py: 1.35 }}
            >
              {paying ? 'Đang xác nhận…' : `${t.payNow} ${formatVnd(finalTotal)}`}
            </Button>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
