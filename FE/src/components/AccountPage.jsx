import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardMedia,
  Chip,
  Collapse,
  Container,
  Divider,
  FormControlLabel,
  Grid2 as Grid,
  Link,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import { useLanguage } from '../i18n/LanguageContext';
import { formatVnd } from '../data/events';
import { authApi } from '../api/auth';

export default function AccountPage({
  initialTab = 'profile',
  profile,
  onSaveProfile,
  myTickets,
  savedEvents,
  recommendedEvents = [],
  onNavigateHome,
  onOpenEvent,
  onSelectTicket,
  onOpenOrganizerCenter,
  onLogout,
}) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [ordersOpen, setOrdersOpen] = useState(true);

  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderTimeTab, setOrderTimeTab] = useState('UPCOMING');

  const [fullName, setFullName] = useState(profile.fullName);
  const [phoneCountryCode, setPhoneCountryCode] = useState(profile.phoneCountryCode || '+84');
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber || '');
  const [dob, setDob] = useState(profile.dob || '');
  const [gender, setGender] = useState(profile.gender || '');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const avatarUrl = profile.avatarUrl || '';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setFullName(profile.fullName || '');
    setPhoneCountryCode(profile.phoneCountryCode || '+84');
    setPhoneNumber(profile.phoneNumber || '');
    setDob(profile.dob || '');
    setGender(profile.gender || '');
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      const savedProfile = await onSaveProfile({
        ...profile,
        fullName: fullName.trim(),
        phoneCountryCode,
        phoneNumber: phoneNumber.trim(),
        dob,
        gender,
      });
      if (savedProfile) {
        setFullName(savedProfile.fullName || '');
        setPhoneCountryCode(savedProfile.phoneCountryCode || '+84');
        setPhoneNumber(savedProfile.phoneNumber || '');
        setDob(savedProfile.dob || '');
        setGender(savedProfile.gender || '');
      }
    } catch (error) {
      setProfileError(error.message || t.profileSaveError);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (newPassword.length < 8) {
      setPasswordError('Mật khẩu mới phải có tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await authApi.changePassword({ oldPassword, newPassword });
      setPasswordSuccess(res?.message || 'Đổi mật khẩu thành công.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Change password error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.';
      setPasswordError(errorMsg);
    } finally {
      setChangingPassword(false);
    }
  };

  const filteredTickets = useMemo(() => {
    const now = new Date();
    let baseList = myTickets;

    // Filter by Time (Upcoming vs Past)
    if (orderTimeTab === 'UPCOMING') {
      baseList = baseList.filter(t => !t.eventDate || new Date(t.eventDate) >= now);
    } else {
      baseList = baseList.filter(t => t.eventDate && new Date(t.eventDate) < now);
    }

    // Filter by Status
    if (orderStatusFilter === 'ALL') return baseList;
    return baseList.filter(t => t.status === orderStatusFilter);
  }, [myTickets, orderStatusFilter, orderTimeTab]);

  const breadcrumbParent =
    activeTab === 'orders' || activeTab === 'membership'
      ? t.myOrders
      : activeTab === 'events'
      ? t.myEvents
      : t.accountSettings;

  const tabTitle =
    activeTab === 'profile'
      ? t.accountInfo
      : activeTab === 'orders'
      ? t.myTickets
      : activeTab === 'membership'
      ? t.myMemberCards
      : t.myEvents;

  const initials = (fullName || 'KN')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <Box
      sx={{
        bgcolor: '#27272a',
        color: '#ffffff',
        flex: 1,
        pt: 3,
        pb: 7,
      }}
    >
      <Container maxWidth="lg">
        {/* Breadcrumb */}
        <Breadcrumbs
          separator={<NavigateNextIcon fontSize="small" sx={{ color: '#71717a' }} />}
          sx={{ mb: 3, fontSize: 13 }}
        >
          <Link
            component="button"
            underline="hover"
            color="#a1a1aa"
            onClick={onNavigateHome}
            sx={{ fontSize: 13 }}
          >
            {t.explore}
          </Link>
          <Typography color="#a1a1aa" fontSize={13}>
            {breadcrumbParent}
          </Typography>
          <Typography color="#e4e4e7" fontSize={13} fontWeight={500}>
            {tabTitle}
          </Typography>
        </Breadcrumbs>

        <Grid container spacing={4} alignItems="flex-start">
          {/* Left Sidebar */}
          <Grid size={{ xs: 12, md: 3 }}>
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              justifyContent="space-between"
              mb={3}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Avatar
                  src={avatarUrl || undefined}
                  sx={{
                    width: 42,
                    height: 42,
                    bgcolor: '#3f3f46',
                    fontWeight: 700,
                    fontSize: 15,
                  }}
                >
                  {initials}
                </Avatar>
                <Box>
                  <Typography variant="caption" color="#a1a1aa" display="block">
                    {t.accountOf}
                  </Typography>
                  <Typography fontWeight={700} fontSize={14.5} color="#fff">
                    {fullName || profile.fullName}
                  </Typography>
                </Box>
              </Stack>
              <ChevronRightIcon sx={{ color: '#a1a1aa', fontSize: 18 }} />
            </Stack>

            <Stack spacing={0.5}>
              {/* Account Settings Collapsible */}
              <Button
                fullWidth
                onClick={() => setSettingsOpen((o) => !o)}
                startIcon={
                  <PersonOutlineIcon
                    sx={{ color: activeTab === 'profile' ? '#2dc275' : '#e4e4e7' }}
                  />
                }
                endIcon={
                  settingsOpen ? (
                    <ExpandMoreIcon sx={{ color: '#a1a1aa' }} />
                  ) : (
                    <ChevronRightIcon sx={{ color: '#a1a1aa' }} />
                  )
                }
                sx={{
                  justifyContent: 'space-between',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: 14,
                  px: 1.25,
                  py: 1,
                  '& .MuiButton-startIcon': { mr: 1.5 },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' },
                }}
              >
                <Box sx={{ flex: 1, textAlign: 'left' }}>{t.accountSettings}</Box>
              </Button>

              <Collapse in={settingsOpen}>
                <Button
                  fullWidth
                  onClick={() => setActiveTab('profile')}
                  sx={{
                    justifyContent: 'flex-start',
                    pl: 5.5,
                    py: 0.75,
                    fontSize: 13.5,
                    fontWeight: activeTab === 'profile' ? 600 : 400,
                    color: activeTab === 'profile' ? '#2dc275' : '#a1a1aa',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.04)' },
                  }}
                >
                  {t.accountInfo}
                </Button>
              </Collapse>

              {/* My Orders Collapsible */}
              <Button
                fullWidth
                onClick={() => setOrdersOpen((o) => !o)}
                startIcon={
                  <ConfirmationNumberOutlinedIcon
                    sx={{
                      color:
                        activeTab === 'orders' || activeTab === 'membership'
                          ? '#2dc275'
                          : '#e4e4e7',
                    }}
                  />
                }
                endIcon={
                  ordersOpen ? (
                    <ExpandMoreIcon sx={{ color: '#a1a1aa' }} />
                  ) : (
                    <ChevronRightIcon sx={{ color: '#a1a1aa' }} />
                  )
                }
                sx={{
                  justifyContent: 'space-between',
                  color:
                    activeTab === 'orders' || activeTab === 'membership'
                      ? '#2dc275'
                      : '#fff',
                  fontWeight: 600,
                  fontSize: 14,
                  px: 1.25,
                  py: 1,
                  '& .MuiButton-startIcon': { mr: 1.5 },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' },
                }}
              >
                <Box sx={{ flex: 1, textAlign: 'left' }}>{t.myOrders}</Box>
              </Button>

              <Collapse in={ordersOpen}>
                <Stack spacing={0.25}>
                  <Button
                    fullWidth
                    onClick={() => setActiveTab('orders')}
                    sx={{
                      justifyContent: 'flex-start',
                      pl: 5.5,
                      py: 0.75,
                      fontSize: 13.5,
                      fontWeight: activeTab === 'orders' ? 600 : 400,
                      color: activeTab === 'orders' ? '#2dc275' : '#a1a1aa',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.04)' },
                    }}
                  >
                    {t.myTickets}
                  </Button>
                  <Button
                    fullWidth
                    onClick={() => setActiveTab('membership')}
                    sx={{
                      justifyContent: 'flex-start',
                      pl: 5.5,
                      py: 0.75,
                      fontSize: 13.5,
                      fontWeight: activeTab === 'membership' ? 600 : 400,
                      color: activeTab === 'membership' ? '#2dc275' : '#a1a1aa',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.04)' },
                    }}
                  >
                    {t.myMemberCards}
                  </Button>
                </Stack>
              </Collapse>

              {/* My Events -> Organizer Center */}
              <Button
                fullWidth
                onClick={() =>
                  onOpenOrganizerCenter
                    ? onOpenOrganizerCenter()
                    : setActiveTab('events')
                }
                startIcon={
                  <EventNoteOutlinedIcon
                    sx={{ color: activeTab === 'events' ? '#2dc275' : '#e4e4e7' }}
                  />
                }
                sx={{
                  justifyContent: 'flex-start',
                  color: activeTab === 'events' ? '#2dc275' : '#fff',
                  fontWeight: 600,
                  fontSize: 14,
                  px: 1.25,
                  py: 1,
                  '& .MuiButton-startIcon': { mr: 1.5 },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' },
                }}
              >
                {t.myEvents}
              </Button>

              {onLogout && (
                <Button
                  fullWidth
                  onClick={onLogout}
                  sx={{
                    justifyContent: 'flex-start',
                    color: '#f87171',
                    fontWeight: 600,
                    fontSize: 14,
                    px: 1.25,
                    py: 1,
                    '&:hover': { bgcolor: 'rgba(248,113,113,0.08)' },
                  }}
                >
                  Đăng xuất
                </Button>
              )}
            </Stack>
          </Grid>

          {/* Right Main Content */}
          <Grid size={{ xs: 12, md: 9 }}>
            <Typography variant="h6" fontWeight={700} color="#fff" mb={1.5}>
              {tabTitle}
            </Typography>
            <Divider sx={{ borderColor: '#3f3f46', mb: 3 }} />

            {/* TAB 1: Profile Information */}
            {activeTab === 'profile' && (
              <>
                <Box
                  component="form"
                  onSubmit={handleSubmit}
                  sx={{ maxWidth: 460, mx: 'auto', pt: 1 }}
                >
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                  <Box sx={{ position: 'relative', display: 'inline-block' }}>
                    <Avatar
                      src={avatarUrl || undefined}
                      sx={{
                        width: 108,
                        height: 108,
                        bgcolor: '#3f3f46',
                        fontSize: 32,
                        fontWeight: 700,
                        border: '3px solid #3f3f46',
                      }}
                    >
                      {initials}
                    </Avatar>
                  </Box>
                </Box>

                <Typography
                  variant="caption"
                  color="#d4d4d8"
                  textAlign="center"
                  display="block"
                  mb={3.5}
                  px={2}
                >
                  {t.accountHelperText}
                </Typography>

                <Typography
                  variant="caption"
                  color="#a1a1aa"
                  textAlign="center"
                  display="block"
                  mb={2}
                >
                  {t.avatarUploadDeferred}
                </Typography>

                {profileError && <Alert severity="error" sx={{ mb: 2 }}>{profileError}</Alert>}

                <Stack spacing={2.25}>
                  <Box>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color="#fff"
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
                      placeholder={t.inputPlaceholder}
                      required
                      sx={{
                        bgcolor: '#fff',
                        borderRadius: '8px',
                        '& fieldset': { border: 'none' },
                      }}
                    />
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color="#fff"
                      display="block"
                      mb={0.75}
                    >
                      {t.phone}
                    </Typography>
                    <Stack direction="row" spacing={1.25}>
                      <Select
                        size="small"
                        value={phoneCountryCode}
                        onChange={(e) => setPhoneCountryCode(e.target.value)}
                        sx={{
                          width: 96,
                          bgcolor: '#fff',
                          borderRadius: '8px',
                          '& fieldset': { border: 'none' },
                        }}
                      >
                        <MenuItem value="+84">+84</MenuItem>
                        <MenuItem value="+1">+1</MenuItem>
                        <MenuItem value="+81">+81</MenuItem>
                      </Select>
                      <TextField
                        fullWidth
                        size="small"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder={t.inputPlaceholder}
                        sx={{
                          bgcolor: '#fff',
                          borderRadius: '8px',
                          '& fieldset': { border: 'none' },
                        }}
                      />
                    </Stack>
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color="#fff"
                      display="block"
                      mb={0.75}
                    >
                      Email
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      value={profile.email}
                      disabled
                      sx={{
                        bgcolor: '#d4d4d8',
                        borderRadius: '8px',
                        '& fieldset': { border: 'none' },
                        '& .MuiInputBase-input.Mui-disabled': {
                          WebkitTextFillColor: '#71717a',
                        },
                      }}
                      slotProps={{
                        input: {
                          endAdornment: (
                            <CheckCircleIcon
                              sx={{ color: '#2dc275', fontSize: 18 }}
                            />
                          ),
                        },
                      }}
                    />
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color="#fff"
                      display="block"
                      mb={0.75}
                    >
                      {t.dobLabel}
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      sx={{
                        bgcolor: '#fff',
                        borderRadius: '8px',
                        '& fieldset': { border: 'none' },
                      }}
                    />
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      fontWeight={700}
                      color="#fff"
                      display="block"
                      mb={0.25}
                    >
                      {t.genderLabel}
                    </Typography>
                    <RadioGroup
                      row
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                    >
                      {[
                        { value: 'male', label: t.male },
                        { value: 'female', label: t.female },
                        { value: 'other', label: t.other },
                      ].map((opt) => (
                        <FormControlLabel
                          key={opt.value}
                          value={opt.value}
                          label={
                            <Typography variant="body2" color="#fff">
                              {opt.label}
                            </Typography>
                          }
                          control={
                            <Radio
                              size="small"
                              sx={{
                                color: '#a1a1aa',
                                '&.Mui-checked': { color: '#2dc275' },
                              }}
                            />
                          }
                        />
                      ))}
                    </RadioGroup>
                  </Box>

                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    size="large"
                    disabled={savingProfile}
                    sx={{
                      mt: 1,
                      py: 1.25,
                      bgcolor: '#2dc275',
                      color: '#fff',
                      fontWeight: 700,
                      borderRadius: '8px',
                      '&:hover': { bgcolor: '#24a863' },
                    }}
                  >
                    {savingProfile ? t.savingProfile : t.saveProfileBtn}
                  </Button>
                </Stack>
              </Box>

              <Divider sx={{ my: 4, borderColor: 'rgba(255,255,255,0.12)' }} />

              <Box component="form" onSubmit={handleChangePassword}>
                <Typography variant="h6" fontWeight={700} color="#fff" mb={2}>
                  Đổi mật khẩu
                </Typography>
                {passwordError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {passwordError}
                  </Alert>
                )}
                {passwordSuccess && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    {passwordSuccess}
                  </Alert>
                )}
                <Stack spacing={2}>
                  <TextField
                    label="Mật khẩu hiện tại"
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    required
                    fullWidth
                    autoComplete="current-password"
                    sx={{
                      '& .MuiOutlinedInput-root': { bgcolor: '#fff', color: '#111827', borderRadius: '8px' },
                      '& .MuiInputLabel-root': { color: '#9ca3af' },
                    }}
                  />
                  <TextField
                    label="Mật khẩu mới"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    fullWidth
                    autoComplete="new-password"
                    helperText="Tối thiểu 8 ký tự"
                    FormHelperTextProps={{ sx: { color: '#a1a1aa' } }}
                    sx={{
                      '& .MuiOutlinedInput-root': { bgcolor: '#fff', color: '#111827', borderRadius: '8px' },
                      '& .MuiInputLabel-root': { color: '#9ca3af' },
                    }}
                  />
                  <TextField
                    label="Xác nhận mật khẩu mới"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    fullWidth
                    autoComplete="new-password"
                    sx={{
                      '& .MuiOutlinedInput-root': { bgcolor: '#fff', color: '#111827', borderRadius: '8px' },
                      '& .MuiInputLabel-root': { color: '#9ca3af' },
                    }}
                  />
                  <Button
                    type="submit"
                    variant="outlined"
                    fullWidth
                    size="large"
                    disabled={changingPassword}
                    sx={{
                      py: 1.2,
                      borderColor: '#2dc275',
                      color: '#2dc275',
                      fontWeight: 700,
                      borderRadius: '8px',
                      '&:hover': { borderColor: '#24a863', bgcolor: 'rgba(45,194,117,0.08)' },
                    }}
                  >
                    {changingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                  </Button>
                </Stack>
              </Box>
            </>
          )}

            {/* TAB 2: My Tickets (Đơn hàng của tôi -> Vé của tôi) */}
            {activeTab === 'orders' && (
              <Box>
                {/* 4 Status Filter Pills */}
                <Grid container spacing={1.5} mb={2.5}>
                  {[
                    { key: 'ALL', label: t.orderStatusAll },
                    { key: 'SUCCESS', label: t.orderStatusSuccess },
                    { key: 'PROCESSING', label: t.orderStatusProcessing },
                    { key: 'CANCELLED', label: t.orderStatusCancelled },
                  ].map((pill) => {
                    const active = orderStatusFilter === pill.key;
                    return (
                      <Grid key={pill.key} size={{ xs: 6, sm: 3 }}>
                        <Button
                          fullWidth
                          size="small"
                          onClick={() => setOrderStatusFilter(pill.key)}
                          sx={{
                            borderRadius: '999px',
                            py: 0.75,
                            fontWeight: 700,
                            fontSize: 13,
                            bgcolor: active ? '#2dc275' : '#52525b',
                            color: '#fff',
                            '&:hover': {
                              bgcolor: active ? '#24a863' : '#71717a',
                            },
                          }}
                        >
                          {pill.label}
                        </Button>
                      </Grid>
                    );
                  })}
                </Grid>

                {/* Upcoming / Past Sub-tabs */}
                <Stack
                  direction="row"
                  justifyContent="center"
                  spacing={5}
                  mb={3.5}
                >
                  {[
                    { key: 'UPCOMING', label: t.orderTabUpcoming },
                    { key: 'PAST', label: t.orderTabPast },
                  ].map((sub) => {
                    const active = orderTimeTab === sub.key;
                    return (
                      <Button
                        key={sub.key}
                        onClick={() => setOrderTimeTab(sub.key)}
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

                {/* Ticket List or Empty State */}
                {filteredTickets.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 5, mb: 5 }}>
                    <Box
                      sx={{
                        width: 140,
                        height: 140,
                        borderRadius: '50%',
                        mx: 'auto',
                        mb: 2.5,
                        background:
                          'linear-gradient(180deg, #f59e0b 0%, #ea580c 55%, #334155 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
                      }}
                    >
                      <ConfirmationNumberOutlinedIcon
                        sx={{ fontSize: 56, color: '#fff' }}
                      />
                    </Box>
                    <Typography variant="body2" color="#d4d4d8" mb={2.5}>
                      {t.noTicketsYet}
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
                    {filteredTickets.map((item) => (
                      <Card
                        component="button"
                        type="button"
                        key={item.id}
                        onClick={() => onSelectTicket?.(item)}
                        sx={{
                          p: 2.25,
                          bgcolor: '#18181b',
                          borderColor: '#3f3f46',
                          color: '#fff',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 2,
                          width: '100%',
                          textAlign: 'left',
                          cursor: onSelectTicket ? 'pointer' : 'default',
                          '&:hover': onSelectTicket
                            ? { borderColor: '#2dc275', bgcolor: '#202024' }
                            : undefined,
                        }}
                      >
                        <Box>
                          {item.orderCode && (
                            <Typography
                              variant="caption"
                              color="#2dc275"
                              fontWeight={700}
                              display="block"
                              mb={0.25}
                            >
                              {item.orderCode}
                            </Typography>
                          )}
                          <Typography fontWeight={700} color="#fff">
                            {item.eventTitle}
                          </Typography>
                          <Typography variant="body2" color="#a1a1aa">
                            {t.tierPrefix} <strong>{item.tierName}</strong> ·{' '}
                            {t.qtyPrefix} <strong>{item.quantity}</strong> ·{' '}
                            {item.venue}
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography fontWeight={700} color="#2dc275" mb={0.5}>
                            {formatVnd(item.total)}
                          </Typography>
                          <Chip
                            label={item.statusLabel || t.available}
                            size="small"
                            sx={{
                              bgcolor: 'rgba(45,194,117,0.16)',
                              color: '#2dc275',
                              fontWeight: 600,
                            }}
                          />
                        </Box>
                      </Card>
                    ))}
                  </Stack>
                )}

                {/* "Có thể bạn cũng thích" Recommended Events */}
                {recommendedEvents.length > 0 && (
                  <Box>
                    <Typography
                      variant="subtitle1"
                      fontWeight={700}
                      color="#fff"
                      textAlign="center"
                      mb={2.5}
                    >
                      {t.youMayAlsoLike}
                    </Typography>

                    <Grid container spacing={2} mb={3.5}>
                      {recommendedEvents.slice(0, 4).map((ev) => (
                        <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 3 }}>
                          <Card
                            onClick={() => onOpenEvent(ev)}
                            sx={{
                              bgcolor: 'transparent',
                              border: 'none',
                              boxShadow: 'none',
                              cursor: 'pointer',
                              '&:hover img': { transform: 'scale(1.03)' },
                            }}
                          >
                            <Box
                              sx={{
                                borderRadius: '10px',
                                overflow: 'hidden',
                                aspectRatio: '16 / 9',
                                mb: 1,
                                bgcolor: '#18181b',
                              }}
                            >
                              <CardMedia
                                component="img"
                                image={ev.image}
                                alt={ev.title}
                                sx={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  transition: 'transform 0.25s ease',
                                }}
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
                            <Typography
                              fontWeight={700}
                              fontSize={12.5}
                              color="#2dc275"
                              mb={0.5}
                            >
                              {t.fromPrice} {formatVnd(ev.priceFrom)}
                            </Typography>
                            <Stack direction="row" spacing={0.5} alignItems="center" color="#a1a1aa">
                              <LocationOnOutlinedIcon sx={{ fontSize: 12 }} />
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
              </Box>
            )}

            {/* TAB 3: Membership Cards (Thẻ thành viên của tôi) */}
            {activeTab === 'membership' && (
              <Stack spacing={3}>
                <Card
                  sx={{
                    p: 3,
                    borderRadius: '16px',
                    background:
                      'linear-gradient(135deg, #064e3b 0%, #2dc275 60%, #0f172a 100%)',
                    border: 'none',
                    color: '#fff',
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    flexWrap="wrap"
                    gap={2}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                        <WorkspacePremiumOutlinedIcon sx={{ color: '#fde047' }} />
                        <Typography fontWeight={800} fontSize={18}>
                          {t.memberCardTitle}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" color="rgba(255,255,255,0.9)" mb={2}>
                        {fullName || profile.fullName} · {profile.email}
                      </Typography>
                      <Chip
                        label={t.memberTierLabel}
                        size="small"
                        sx={{
                          bgcolor: '#fde047',
                          color: '#0f172a',
                          fontWeight: 800,
                        }}
                      />
                    </Box>

                    <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                      <Typography variant="caption" color="rgba(255,255,255,0.85)">
                        {t.memberPointsLabel}
                      </Typography>
                      <Typography variant="h4" fontWeight={900} color="#fff">
                        {1250 + myTickets.length * 100} pts
                      </Typography>
                    </Box>
                  </Stack>
                </Card>

                <Card
                  sx={{
                    p: 3,
                    bgcolor: '#18181b',
                    borderColor: '#3f3f46',
                    borderRadius: '14px',
                  }}
                >
                  <Typography fontWeight={700} color="#fff" mb={1.75}>
                    {t.memberBenefitsTitle}
                  </Typography>
                  <Stack spacing={1.25}>
                    {[t.memberBenefit1, t.memberBenefit2, t.memberBenefit3].map(
                      (benefit) => (
                        <Stack
                          key={benefit}
                          direction="row"
                          spacing={1.25}
                          alignItems="center"
                        >
                          <CheckCircleIcon sx={{ color: '#2dc275', fontSize: 18 }} />
                          <Typography variant="body2" color="#d4d4d8">
                            {benefit}
                          </Typography>
                        </Stack>
                      )
                    )}
                  </Stack>
                </Card>
              </Stack>
            )}

            {/* TAB 4: Saved Events (Sự kiện của tôi) */}
            {activeTab === 'events' && (
              <Grid container spacing={2.5}>
                {savedEvents.length === 0 ? (
                  <Grid size={{ xs: 12 }}>
                    <Card
                      sx={{
                        p: 5,
                        textAlign: 'center',
                        bgcolor: '#18181b',
                        borderColor: '#3f3f46',
                      }}
                    >
                      <Typography color="#a1a1aa">{t.noSavedEvents}</Typography>
                    </Card>
                  </Grid>
                ) : (
                  savedEvents.map((ev) => (
                    <Grid key={ev.id} size={{ xs: 12, sm: 6, md: 4 }}>
                      <Card
                        onClick={() => onOpenEvent(ev)}
                        sx={{
                          bgcolor: '#18181b',
                          borderColor: '#3f3f46',
                          cursor: 'pointer',
                          overflow: 'hidden',
                          '&:hover': { borderColor: '#2dc275' },
                        }}
                      >
                        <Box
                          component="img"
                          src={ev.image}
                          alt={ev.title}
                          sx={{
                            width: '100%',
                            height: 150,
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                        <Box sx={{ p: 1.75 }}>
                          <Typography fontWeight={700} color="#fff" noWrap mb={0.5}>
                            {ev.title}
                          </Typography>
                          <Typography fontWeight={700} fontSize={13} color="#2dc275">
                            {t.fromPrice} {formatVnd(ev.priceFrom)}
                          </Typography>
                        </Box>
                      </Card>
                    </Grid>
                  ))
                )}
              </Grid>
            )}
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
