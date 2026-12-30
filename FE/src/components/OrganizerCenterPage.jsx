import { useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid2 as Grid,
  IconButton,
  InputBase,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import SearchIcon from '@mui/icons-material/Search';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import AddIcon from '@mui/icons-material/Add';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import CloseIcon from '@mui/icons-material/Close';
import { useLanguage } from '../i18n/LanguageContext';
import { formatVnd } from '../data/events';

export default function OrganizerCenterPage({
  profile,
  organizerEvents,
  onCreateEvent,
  onNavigateHome,
  onNavigateAccount,
}) {
  const { lang, setLang, t } = useLanguage();
  const [activeMenu, setActiveMenu] = useState('events');
  const [statusTab, setStatusTab] = useState('UPCOMING');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newVenue, setNewVenue] = useState('TP. Hồ Chí Minh');
  const [newDate, setNewDate] = useState('2026-12-29');
  const [newPrice, setNewPrice] = useState('750000');
  const [newStatus, setNewStatus] = useState('UPCOMING');

  const filteredEvents = useMemo(() => {
    const kw = search.trim().toLowerCase();
    return organizerEvents.filter((ev) => {
      const matchTab = ev.orgStatus === statusTab;
      const matchKw =
        !kw ||
        ev.title.toLowerCase().includes(kw) ||
        ev.venue.toLowerCase().includes(kw);
      return matchTab && matchKw;
    });
  }, [organizerEvents, statusTab, search]);

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateEvent({
      id: Date.now(),
      title: newTitle.trim(),
      venue: newVenue.trim(),
      date: newDate,
      price: Number(newPrice) || 500000,
      orgStatus: newStatus,
      soldCount: 0,
    });
    setNewTitle('');
    setStatusTab(newStatus);
    setCreateOpen(false);
  };

  const initials = (profile.fullName || 'KN')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const pageTitle =
    activeMenu === 'events'
      ? t.myEvents
      : activeMenu === 'reports'
      ? t.orgReports
      : t.orgTerms;

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        bgcolor: '#0f1012',
        color: '#fff',
      }}
    >
      {/* Left Organizer Sidebar */}
      <Box
        sx={{
          width: { xs: 72, md: 245 },
          flexShrink: 0,
          bgcolor: '#181a1b',
          borderRight: '1px solid #27272a',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          py: 2,
          px: { xs: 1, md: 2 },
        }}
      >
        <Box>
          {/* Organizer Center Brand */}
          <Stack
            direction="row"
            spacing={1.25}
            alignItems="center"
            onClick={onNavigateHome}
            sx={{ cursor: 'pointer', mb: 3.5, px: 0.75 }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: '8px',
                bgcolor: '#2dc275',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ConfirmationNumberOutlinedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              sx={{ display: { xs: 'none', md: 'flex' } }}
            >
              <Typography fontWeight={700} fontSize={14.5} color="#2dc275">
                {t.orgCenter}
              </Typography>
              <KeyboardArrowDownIcon sx={{ color: '#a1a1aa', fontSize: 18 }} />
            </Stack>
          </Stack>

          {/* Sidebar Nav Items */}
          <Stack spacing={0.75}>
            {[
              {
                key: 'events',
                label: t.myEvents,
                icon: <EventAvailableOutlinedIcon fontSize="small" />,
              },
              {
                key: 'reports',
                label: t.orgReports,
                icon: <FolderOpenOutlinedIcon fontSize="small" />,
              },
              {
                key: 'terms',
                label: t.orgTerms,
                icon: <DescriptionOutlinedIcon fontSize="small" />,
              },
            ].map((item) => {
              const active = activeMenu === item.key;
              return (
                <Button
                  key={item.key}
                  fullWidth
                  onClick={() => setActiveMenu(item.key)}
                  startIcon={item.icon}
                  sx={{
                    justifyContent: { xs: 'center', md: 'flex-start' },
                    color: active ? '#fff' : '#d4d4d8',
                    bgcolor: active ? 'rgba(45, 194, 117, 0.14)' : 'transparent',
                    borderRadius: '10px',
                    px: { xs: 1, md: 1.5 },
                    py: 1.1,
                    fontSize: 13.5,
                    fontWeight: active ? 600 : 500,
                    '& .MuiButton-startIcon': {
                      color: active ? '#2dc275' : '#e4e4e7',
                      mr: { xs: 0, md: 1.5 },
                    },
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.06)' },
                  }}
                >
                  <Box sx={{ display: { xs: 'none', md: 'block' }, textAlign: 'left' }}>
                    {item.label}
                  </Box>
                </Button>
              );
            })}
          </Stack>
        </Box>

        {/* Bottom Language Switcher */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          px={1}
          sx={{ display: { xs: 'none', md: 'flex' } }}
        >
          <Typography variant="caption" color="#a1a1aa">
            {t.footerLanguage}
          </Typography>
          <Button
            size="small"
            onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
            sx={{
              bgcolor: '#27272a',
              color: '#fff',
              borderRadius: '999px',
              px: 1.5,
              py: 0.3,
              fontSize: 12,
              fontWeight: 600,
              minWidth: 'auto',
            }}
          >
            {lang === 'vi' ? 'Vie' : 'Eng'}
          </Button>
        </Stack>
      </Box>

      {/* Right Main Workspace */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background:
            'radial-gradient(ellipse 75% 420px at 20% 25%, rgba(16, 85, 48, 0.35), transparent), #0f1012',
        }}
      >
        {/* Top Organizer Header */}
        <Box
          sx={{
            height: 64,
            px: { xs: 2, md: 3.5 },
            bgcolor: '#1f2023',
            borderBottom: '1px solid #27272a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="h6" fontWeight={700} color="#fff">
            {pageTitle}
          </Typography>

          <Stack direction="row" alignItems="center" spacing={2}>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{
                bgcolor: '#2dc275',
                color: '#fff',
                fontWeight: 700,
                borderRadius: '999px',
                px: 2,
                py: 0.75,
                '&:hover': { bgcolor: '#24a863' },
              }}
            >
              {t.orgCreateEvent}
            </Button>

            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              onClick={onNavigateAccount}
              sx={{ cursor: 'pointer' }}
            >
              <Avatar
                src={profile.avatarUrl || undefined}
                sx={{ width: 32, height: 32, bgcolor: '#3f3f46', fontSize: 13 }}
              >
                {initials}
              </Avatar>
              <Typography
                variant="body2"
                color="#e4e4e7"
                sx={{ display: { xs: 'none', sm: 'block' } }}
              >
                {t.account}
              </Typography>
              <KeyboardArrowDownIcon sx={{ color: '#a1a1aa', fontSize: 17 }} />
            </Stack>
          </Stack>
        </Box>

        {/* Workspace Body */}
        <Box sx={{ p: { xs: 2, md: 3.5 }, flex: 1 }}>
          <Grid container spacing={3} alignItems="flex-start">
            {/* Left/Center Main Area */}
            <Grid size={{ xs: 12, lg: 8.8 }}>
              {activeMenu === 'events' && (
                <>
                  {/* Search + 4 Status Tabs */}
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={2}
                    alignItems={{ xs: 'stretch', md: 'center' }}
                    justifyContent="space-between"
                    mb={4}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        bgcolor: '#fff',
                        borderRadius: '8px',
                        pl: 1.5,
                        pr: 0.5,
                        py: 0.35,
                        width: { xs: '100%', md: 290 },
                      }}
                    >
                      <SearchIcon sx={{ color: '#64748b', fontSize: 18, mr: 1 }} />
                      <InputBase
                        placeholder={t.orgSearchPlaceholder}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        sx={{ flex: 1, fontSize: 13.5, color: '#0f172a' }}
                      />
                      <Button
                        size="small"
                        sx={{
                          color: '#475569',
                          fontSize: 12.5,
                          fontWeight: 600,
                          borderLeft: '1px solid #e2e8f0',
                          borderRadius: 0,
                          pl: 1.5,
                        }}
                      >
                        {t.searchBtn}
                      </Button>
                    </Box>

                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        bgcolor: '#fff',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        flex: 1,
                        maxWidth: { md: 480 },
                      }}
                    >
                      {[
                        { key: 'UPCOMING', label: t.orgTabUpcoming },
                        { key: 'PAST', label: t.orgTabPast },
                        { key: 'PENDING', label: t.orgTabPending },
                        { key: 'DRAFT', label: t.orgTabDraft },
                      ].map((tab) => {
                        const active = statusTab === tab.key;
                        return (
                          <Button
                            key={tab.key}
                            onClick={() => setStatusTab(tab.key)}
                            sx={{
                              borderRadius: 0,
                              py: 0.85,
                              fontSize: 13,
                              fontWeight: active ? 700 : 500,
                              bgcolor: active ? '#2dc275' : '#fff',
                              color: active ? '#fff' : '#0f172a',
                              '&:hover': {
                                bgcolor: active ? '#24a863' : '#f1f5f9',
                              },
                            }}
                          >
                            {tab.label}
                          </Button>
                        );
                      })}
                    </Box>
                  </Stack>

                  {/* Event List or Empty Inbox */}
                  {filteredEvents.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 12 }}>
                      <InboxOutlinedIcon
                        sx={{ fontSize: 60, color: '#e4e4e7', mb: 1.5 }}
                      />
                      <Typography variant="body2" color="#a1a1aa">
                        {t.orgNoEvents}
                      </Typography>
                    </Box>
                  ) : (
                    <Stack spacing={1.75}>
                      {filteredEvents.map((ev) => (
                        <Card
                          key={ev.id}
                          sx={{
                            p: 2.25,
                            bgcolor: '#18191c',
                            borderColor: '#27272a',
                            color: '#fff',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 2,
                          }}
                        >
                          <Box>
                            <Typography fontWeight={700} color="#fff">
                              {ev.title}
                            </Typography>
                            <Typography variant="caption" color="#a1a1aa">
                              {ev.date} · {ev.venue}
                            </Typography>
                          </Box>
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<QrCode2Icon />}
                              sx={{
                                color: '#2dc275',
                                borderColor: 'rgba(45,194,117,0.4)',
                                borderRadius: '8px',
                                textTransform: 'none',
                                fontWeight: 600,
                                '&:hover': {
                                  borderColor: '#2dc275',
                                  bgcolor: 'rgba(45,194,117,0.08)',
                                },
                              }}
                              onClick={() => alert(`Mở giao diện Quản lý Check-in & Quét vé QR cho sự kiện: ${ev.title}`)}
                            >
                              Check-in / QR
                            </Button>
                        </Card>
                      ))}
                    </Stack>
                  )}
                </>
              )}

              {activeMenu === 'reports' && (
                <Grid container spacing={2.5}>
                  {[
                    {
                      label: 'Sự kiện đang quản lý',
                      value: String(organizerEvents.length),
                      accent: '#fff',
                    },
                    {
                      label: 'Tổng vé đã phát hành',
                      value: '1.240',
                      accent: '#2dc275',
                    },
                    {
                      label: 'Tỷ lệ bán lố (Overselling)',
                      value: '0%',
                      accent: '#2dc275',
                    },
                  ].map((stat) => (
                    <Grid key={stat.label} size={{ xs: 12, sm: 4 }}>
                      <Card
                        sx={{
                          p: 2.5,
                          bgcolor: '#18191c',
                          borderColor: '#27272a',
                        }}
                      >
                        <Typography variant="caption" color="#a1a1aa" display="block" mb={1}>
                          {stat.label}
                        </Typography>
                        <Typography variant="h4" fontWeight={800} color={stat.accent}>
                          {stat.value}
                        </Typography>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}

              {activeMenu === 'terms' && (
                <Card sx={{ p: 3, bgcolor: '#18191c', borderColor: '#27272a' }}>
                  <Typography fontWeight={700} color="#fff" mb={1.5}>
                    {t.orgTerms}
                  </Typography>
                  <Typography variant="body2" color="#a1a1aa" lineHeight={1.8}>
                    Ban tổ chức cam kết cung cấp thông tin sự kiện chính xác, minh bạch
                    số lượng vé mở bán theo từng hạng TicketTier và tuân thủ quy trình
                    giữ chỗ 10 phút TTL trên hệ thống TicketFlow.
                  </Typography>
                </Card>
              )}
            </Grid>

            {/* Right Event Manager App Promo Card */}
            <Grid size={{ xs: 12, lg: 3.2 }}>
              <Card
                sx={{
                  p: 2.5,
                  bgcolor: '#18191c',
                  borderColor: '#27272a',
                  borderRadius: '16px',
                  textAlign: 'center',
                }}
              >
                <Stack
                  direction="row"
                  spacing={0.75}
                  justifyContent="center"
                  alignItems="center"
                  mb={1.5}
                >
                  <CampaignOutlinedIcon sx={{ color: '#2dc275', fontSize: 18 }} />
                  <Typography variant="caption" fontWeight={700} color="#e4e4e7">
                    {t.orgAppTitle}
                  </Typography>
                </Stack>

                <Typography fontWeight={700} fontSize={14} color="#fff">
                  {t.orgScanFast}
                </Typography>
                <Typography fontWeight={700} fontSize={14} color="#2dc275" mb={2}>
                  {t.orgScanSub}
                </Typography>

                {/* Stylized Check-in QR Preview */}
                <Paper
                  sx={{
                    mx: 'auto',
                    width: 150,
                    p: 2,
                    borderRadius: '16px',
                    bgcolor: '#0f1012',
                    border: '2px solid #2dc275',
                    mb: 2,
                  }}
                >
                  <Typography variant="caption" color="#2dc275" fontWeight={700} display="block" mb={1}>
                    CHECK-IN QR
                  </Typography>
                  <Box
                    sx={{
                      bgcolor: '#fff',
                      p: 1,
                      borderRadius: '8px',
                      display: 'inline-flex',
                    }}
                  >
                    <QrCode2Icon sx={{ fontSize: 76, color: '#0f172a' }} />
                  </Box>
                </Paper>

                <Typography variant="caption" color="#a1a1aa" display="block" mb={1.5}>
                  {t.orgDownloadApp}
                </Typography>

                <Stack direction="row" spacing={1.5} justifyContent="center" alignItems="center">
                  <Box
                    sx={{
                      bgcolor: '#fff',
                      p: 0.6,
                      borderRadius: '6px',
                      display: 'inline-flex',
                    }}
                  >
                    <QrCode2Icon sx={{ fontSize: 44, color: '#0f172a' }} />
                  </Box>
                  <Stack spacing={0.75}>
                    <Chip
                      label="Google Play"
                      size="small"
                      sx={{ bgcolor: '#0f1012', color: '#fff', border: '1px solid #3f3f46' }}
                    />
                    <Chip
                      label="App Store"
                      size="small"
                      sx={{ bgcolor: '#0f1012', color: '#fff', border: '1px solid #3f3f46' }}
                    />
                  </Stack>
                </Stack>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </Box>

      {/* Create Event Modal */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pr: 5 }}>
          <Typography fontWeight={800}>{t.orgCreateEvent}</Typography>
          <IconButton
            onClick={() => setCreateOpen(false)}
            sx={{ position: 'absolute', right: 10, top: 10 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleCreateSubmit} sx={{ pt: 1 }}>
            <Stack spacing={2}>
              <TextField
                fullWidth
                size="small"
                label="Tên sự kiện"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="VD: TicketFlow Year-End Concert"
              />
              <TextField
                fullWidth
                size="small"
                label="Địa điểm"
                required
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
              />
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Ngày tổ chức"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Giá vé từ (VNĐ)"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
              <Select
                size="small"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                <MenuItem value="UPCOMING">{t.orgTabUpcoming}</MenuItem>
                <MenuItem value="PENDING">{t.orgTabPending}</MenuItem>
                <MenuItem value="DRAFT">{t.orgTabDraft}</MenuItem>
              </Select>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                sx={{
                  bgcolor: '#2dc275',
                  py: 1.15,
                  '&:hover': { bgcolor: '#24a863' },
                }}
              >
                {t.orgCreateEvent}
              </Button>
            </Stack>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
}
