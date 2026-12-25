import {
  Box,
  Button,
  Container,
  Divider,
  Grid2 as Grid,
  Stack,
  Typography,
} from '@mui/material';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import PhoneInTalkOutlinedIcon from '@mui/icons-material/PhoneInTalkOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LanguageIcon from '@mui/icons-material/Language';
import { useLanguage } from '../i18n/LanguageContext';

export default function Footer({ onNavigateHome }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: '#18181b',
        color: '#e4e4e7',
        borderTop: '1px solid #27272a',
        pt: 6,
        pb: 4,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4} mb={5}>
          {/* Brand & Hotline */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack
              direction="row"
              spacing={1.25}
              alignItems="center"
              mb={1.75}
              onClick={onNavigateHome}
              sx={{ cursor: 'pointer' }}
            >
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '9px',
                  bgcolor: '#2dc275',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ConfirmationNumberOutlinedIcon fontSize="small" />
              </Box>
              <Typography variant="h6" fontWeight={800} color="#fff">
                TicketFlow
              </Typography>
            </Stack>

            <Typography
              variant="body2"
              color="#a1a1aa"
              lineHeight={1.65}
              mb={2.5}
            >
              {t.footerDesc}
            </Typography>

            <Stack spacing={1}>
              <Stack direction="row" spacing={1} alignItems="center">
                <PhoneInTalkOutlinedIcon sx={{ fontSize: 16, color: '#2dc275' }} />
                <Typography variant="caption" color="#d4d4d8">
                  {t.footerHotline}: <strong>1900 6408</strong> ({t.footerWorkingHours})
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <EmailOutlinedIcon sx={{ fontSize: 16, color: '#2dc275' }} />
                <Typography variant="caption" color="#d4d4d8">
                  support@ticketflow.vn
                </Typography>
              </Stack>
            </Stack>
          </Grid>

          {/* For Customers */}
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <Typography fontWeight={700} fontSize={14} color="#fff" mb={1.75}>
              {t.footerForCustomers}
            </Typography>
            <Stack spacing={1.1}>
              {[
                t.footerGuide,
                t.footerTerms,
                t.footerPrivacy,
                t.footerRefund,
              ].map((label) => (
                <Typography
                  key={label}
                  variant="body2"
                  sx={{
                    color: '#a1a1aa',
                    cursor: 'pointer',
                    '&:hover': { color: '#2dc275' },
                  }}
                >
                  {label}
                </Typography>
              ))}
            </Stack>
          </Grid>

          {/* For Organizers */}
          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <Typography fontWeight={700} fontSize={14} color="#fff" mb={1.75}>
              {t.footerForOrganizers}
            </Typography>
            <Stack spacing={1.1}>
              {[
                t.footerCreateEvent,
                t.footerPartner,
                t.footerArchitecture,
              ].map((label) => (
                <Typography
                  key={label}
                  variant="body2"
                  sx={{
                    color: '#a1a1aa',
                    cursor: 'pointer',
                    '&:hover': { color: '#2dc275' },
                  }}
                >
                  {label}
                </Typography>
              ))}
            </Stack>
          </Grid>

          {/* Language Switcher */}
          <Grid size={{ xs: 12, sm: 4, md: 3 }}>
            <Typography fontWeight={700} fontSize={14} color="#fff" mb={1.75}>
              {t.footerLanguage}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant={lang === 'vi' ? 'contained' : 'outlined'}
                startIcon={<LanguageIcon fontSize="small" />}
                onClick={() => setLang('vi')}
                sx={{
                  minWidth: 112,
                  whiteSpace: 'nowrap',
                  bgcolor: lang === 'vi' ? '#2dc275' : 'transparent',
                  borderColor: lang === 'vi' ? '#2dc275' : '#3f3f46',
                  color: '#fff',
                  '&:hover': {
                    bgcolor: lang === 'vi' ? '#24a863' : 'rgba(255,255,255,0.06)',
                    borderColor: '#2dc275',
                  },
                }}
              >
                Tiếng Việt
              </Button>
              <Button
                size="small"
                variant={lang === 'en' ? 'contained' : 'outlined'}
                onClick={() => setLang('en')}
                sx={{
                  minWidth: 92,
                  whiteSpace: 'nowrap',
                  bgcolor: lang === 'en' ? '#2dc275' : 'transparent',
                  borderColor: lang === 'en' ? '#2dc275' : '#3f3f46',
                  color: '#fff',
                  '&:hover': {
                    bgcolor: lang === 'en' ? '#24a863' : 'rgba(255,255,255,0.06)',
                    borderColor: '#2dc275',
                  },
                }}
              >
                English
              </Button>
            </Stack>
          </Grid>
        </Grid>

        <Divider sx={{ borderColor: '#27272a', mb: 2.5 }} />

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1}
        >
          <Typography variant="caption" color="#71717a">
            {t.footerCopyright}
          </Typography>
          <Typography variant="caption" color="#71717a">
            Java 21 · Spring Boot 3.4 · MySQL 8.0 · Redis 7.2 · React + Material UI
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
