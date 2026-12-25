import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Container,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid2 as Grid,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { formatVnd } from '../data/events';
import { useLanguage } from '../i18n/LanguageContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;

const formatCountdown = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

function isValidBirthDate(value) {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return false;
  const [, dayValue, monthValue, yearValue] = match;
  const day = Number(dayValue);
  const month = Number(monthValue);
  const year = Number(yearValue);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= new Date()
  );
}

export default function BookingQuestionsPage({
  checkoutData,
  onBack,
  onContinue,
  submitting = false,
}) {
  const { t } = useLanguage();
  const {
    event,
    items = [],
    quantity,
    total,
    initialSeconds = 585,
    bookingQuestions = {},
  } = checkoutData;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [answers, setAnswers] = useState({
    agreement: bookingQuestions.agreement || '',
    email: bookingQuestions.email || '',
    phone: bookingQuestions.phone || '',
    birthDate: bookingQuestions.birthDate || '',
    lineId: bookingQuestions.lineId || '',
  });
  const [submitted, setSubmitted] = useState(false);

  const isEmailValid = EMAIL_PATTERN.test(answers.email.trim());
  const isPhoneValid = PHONE_PATTERN.test(answers.phone.trim());
  const isBirthDateValid = isValidBirthDate(answers.birthDate);
  const isLineIdValid = answers.lineId.trim().length > 0;
  const isFormValid =
    answers.agreement === 'agree' &&
    isEmailValid &&
    isPhoneValid &&
    isBirthDateValid &&
    isLineIdValid;

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const updateAnswer = (field) => (eventValue) => {
    setAnswers((current) => ({ ...current, [field]: eventValue }));
  };

  const handleSubmit = (eventObject) => {
    eventObject.preventDefault();
    setSubmitted(true);
    if (!isFormValid || secondsLeft === 0 || submitting) return;
    onContinue({ ...answers, initialSeconds: secondsLeft });
  };

  return (
    <Box sx={{ width: '100%', bgcolor: '#050505', color: '#f4f4f5', minHeight: '100%' }}>
      <Box
        sx={{
          color: '#fff',
          backgroundImage: `linear-gradient(90deg, rgba(5, 12, 10, 0.94), rgba(5, 12, 10, 0.62)), url(${event.image || ''})`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          py: { xs: 2, sm: 2.5 },
        }}
      >
        <Container maxWidth="md">
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, sm: 9 }}>
              <Typography
                component="h1"
                fontSize={{ xs: 16, sm: 18 }}
                fontWeight={800}
                textTransform="uppercase"
              >
                {event.title}
              </Typography>
              <Divider sx={{ borderColor: 'rgba(255,255,255,0.5)', my: 1 }} />
              <Stack spacing={0.75}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <CalendarMonthOutlinedIcon fontSize="small" />
                  <Typography variant="caption" fontWeight={700}>
                    {event.dateTitle || event.dateDisplay}
                    {event.timeRange ? ` · ${event.timeRange}` : ''}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <LocationOnOutlinedIcon fontSize="small" />
                  <Typography variant="caption" fontWeight={700}>
                    {event.venueName || event.venue}
                  </Typography>
                </Stack>
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <Box
                sx={{
                  bgcolor: 'rgba(65, 75, 72, 0.9)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '9px',
                  py: 1.5,
                  px: 1,
                  textAlign: 'center',
                }}
              >
                <Typography variant="caption">{t.completeBookingWithin}</Typography>
                <Typography
                  fontSize={{ xs: 25, sm: 29 }}
                  fontWeight={800}
                  color="#ff4055"
                  mt={0.5}
                >
                  {formatCountdown(secondsLeft)}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ py: { xs: 2.5, sm: 3 } }}>
        <Typography
          component="h2"
          fontSize={15}
          fontWeight={800}
          color="#2dc275"
          mb={2}
        >
          {t.questionnaireTitle}
        </Typography>

        <Grid container spacing={1.5} alignItems="flex-start">
          <Grid size={{ xs: 12, md: 8 }}>
            <Card
              component="form"
              id="booking-questions-form"
              noValidate
              onSubmit={handleSubmit}
              sx={{
                bgcolor: '#38393e',
                color: '#f4f4f5',
                borderRadius: '9px',
                overflow: 'hidden',
              }}
            >
              <Box sx={{ height: 24, bgcolor: '#505158' }} />
              <Stack spacing={2.25} p={{ xs: 1.5, sm: 2 }}>
                <FormControl error={submitted && answers.agreement !== 'agree'}>
                  <FormLabel
                    sx={{
                      color: '#f4f4f5',
                      fontSize: 12,
                      fontWeight: 700,
                      '&.Mui-focused': { color: '#f4f4f5' },
                    }}
                  >
                    {t.termsConsentQuestion} <Box component="span" color="#ff4055">*</Box>
                  </FormLabel>
                  <RadioGroup
                    value={answers.agreement}
                    onChange={(eventObject) => updateAnswer('agreement')(eventObject.target.value)}
                    sx={{ mt: 0.5 }}
                  >
                    <FormControlLabel
                      value="agree"
                      control={<Radio size="small" sx={{ color: '#fff', '&.Mui-checked': { color: '#2dc275' } }} />}
                      label={<Typography fontSize={12}>{t.termsAgree}</Typography>}
                    />
                    <FormControlLabel
                      value="decline"
                      control={<Radio size="small" sx={{ color: '#fff', '&.Mui-checked': { color: '#2dc275' } }} />}
                      label={<Typography fontSize={12}>{t.termsDecline}</Typography>}
                    />
                  </RadioGroup>
                  {submitted && answers.agreement !== 'agree' && (
                    <Typography variant="caption" color="#ff8b98">
                      {t.termsRequiredError}
                    </Typography>
                  )}
                </FormControl>

                <Box>
                  <Typography fontSize={12} fontWeight={700} mb={0.5}>
                    {t.bookingEmailQuestion} <Box component="span" color="#ff4055">*</Box>
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="email"
                    value={answers.email}
                    onChange={(eventObject) => updateAnswer('email')(eventObject.target.value)}
                    placeholder={t.answerPlaceholder}
                    error={(submitted || Boolean(answers.email)) && !isEmailValid}
                    helperText={
                      (submitted || Boolean(answers.email)) && !isEmailValid
                        ? t.validEmailRequired
                        : ' '
                    }
                    sx={darkFieldSx}
                  />
                </Box>

                <Box>
                  <Typography fontSize={12} fontWeight={700} mb={0.5}>
                    {t.bookingPhoneQuestion} <Box component="span" color="#ff4055">*</Box>
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    type="tel"
                    value={answers.phone}
                    onChange={(eventObject) => updateAnswer('phone')(eventObject.target.value)}
                    placeholder={t.answerPlaceholder}
                    error={(submitted || Boolean(answers.phone)) && !isPhoneValid}
                    helperText={
                      (submitted || Boolean(answers.phone)) && !isPhoneValid
                        ? t.validPhoneRequired
                        : ' '
                    }
                    sx={darkFieldSx}
                  />
                </Box>

                <Box>
                  <Typography fontSize={12} fontWeight={700} mb={0.5}>
                    {t.birthDateQuestion} <Box component="span" color="#ff4055">*</Box>
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder={t.answerPlaceholder}
                    value={answers.birthDate}
                    onChange={(eventObject) => updateAnswer('birthDate')(eventObject.target.value)}
                    inputProps={{ inputMode: 'numeric', pattern: '\\d{2}/\\d{2}/\\d{4}' }}
                    error={submitted && !isBirthDateValid}
                    helperText={
                      submitted && !isBirthDateValid ? t.validBirthDateRequired : ' '
                    }
                    sx={darkFieldSx}
                  />
                </Box>

                <Box>
                  <Typography fontSize={12} fontWeight={700} mb={0.5}>
                    {t.lineIdQuestion} <Box component="span" color="#ff4055">*</Box>
                  </Typography>
                  <TextField
                    fullWidth
                    size="small"
                    value={answers.lineId}
                    onChange={(eventObject) => updateAnswer('lineId')(eventObject.target.value)}
                    placeholder={t.answerPlaceholder}
                    error={submitted && !isLineIdValid}
                    helperText={
                      submitted && !isLineIdValid ? t.requiredAnswerError : ' '
                    }
                    sx={darkFieldSx}
                  />
                </Box>

                {secondsLeft === 0 && (
                  <Typography variant="caption" color="#ff8b98">
                    {t.holdExpired}
                  </Typography>
                )}
              </Stack>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Card
              sx={{
                p: 1.5,
                bgcolor: '#fff',
                color: '#25262a',
                borderRadius: '9px',
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography fontSize={12} fontWeight={800}>
                  {t.bookingInfo}
                </Typography>
                <Button
                  onClick={onBack}
                  disabled={submitting}
                  size="small"
                  sx={{ minWidth: 0, p: 0, fontSize: 11, textTransform: 'none' }}
                >
                  {t.changeTickets}
                </Button>
              </Stack>

              <Stack direction="row" justifyContent="space-between" mb={0.75}>
                <Typography fontSize={11} fontWeight={700}>{t.ticketTypeLabel}</Typography>
                <Typography fontSize={11} fontWeight={700}>{t.quantityLabel}</Typography>
              </Stack>
              <Stack spacing={0.75}>
                {items.map(({ tier, quantity: itemQuantity, total: itemTotal, seatIds = [] }) => (
                  <Box key={tier.id}>
                    <Stack direction="row" justifyContent="space-between" gap={1}>
                      <Typography fontSize={10.5}>{tier.name}</Typography>
                      <Typography fontSize={10.5}>{String(itemQuantity).padStart(2, '0')}</Typography>
                    </Stack>
                    {seatIds.length > 0 && (
                      <Typography fontSize={10} color="text.secondary">
                        {t.selectedSeatsLabel}: {seatIds.join(', ')}
                      </Typography>
                    )}
                    <Stack direction="row" justifyContent="space-between" gap={1}>
                      <Typography fontSize={10} color="text.secondary">
                        {formatVnd(tier.price)} × {itemQuantity}
                      </Typography>
                      <Typography fontSize={10} color="text.secondary">
                        {formatVnd(itemTotal)}
                      </Typography>
                    </Stack>
                  </Box>
                ))}
              </Stack>
              <Divider sx={{ my: 1 }} />
              <Stack direction="row" justifyContent="space-between" mb={1}>
                <Typography fontSize={11} fontWeight={700}>
                  {t.subtotal} ({quantity} {t.ticketsUnit})
                </Typography>
                <Typography fontSize={11} fontWeight={800} color="success.main">
                  {formatVnd(total)}
                </Typography>
              </Stack>
              <Typography
                variant="caption"
                display="block"
                color="text.secondary"
                textAlign="center"
                mb={1}
              >
                {isFormValid ? ' ' : t.answerAllQuestions}
              </Typography>
              <Button
                type="submit"
                form="booking-questions-form"
                variant="contained"
                fullWidth
                disabled={!isFormValid || secondsLeft === 0 || submitting}
                sx={{
                  bgcolor: '#2dc275',
                  fontSize: 12,
                  fontWeight: 800,
                  '&:hover': { bgcolor: '#25a965' },
                }}
              >
                {t.continueToPayment} »
              </Button>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

const darkFieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#26272b',
    color: '#fff',
    borderRadius: '4px',
    '& fieldset': { borderColor: 'transparent' },
    '&:hover fieldset': { borderColor: '#55565d' },
    '&.Mui-focused fieldset': { borderColor: '#2dc275' },
    '& input': { py: 1.1, fontSize: 12 },
    '& input::placeholder': { color: '#a1a1aa', opacity: 1 },
  },
  '& .MuiFormHelperText-root': { minHeight: 16, mt: 0.4, fontSize: 10 },
};
