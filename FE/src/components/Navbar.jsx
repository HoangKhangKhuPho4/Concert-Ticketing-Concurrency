import { useMemo, useState } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  ClickAwayListener,
  Container,
  InputBase,
  Menu,
  MenuItem,
  Paper,
  Select,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { useLanguage } from '../i18n/LanguageContext';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import TranslateIcon from '@mui/icons-material/Translate';
import { formatVnd } from '../data/events';


const CITIES = [
  { value: 'ALL', label: 'Tất cả khu vực' },
  { value: 'TP. Hồ Chí Minh', label: 'TP. Hồ Chí Minh' },
  { value: 'Hà Nội', label: 'Hà Nội' },
  { value: 'Đà Nẵng', label: 'Đà Nẵng' },
];

export default function Navbar({
  activeNav,
  onChangeNav,
  selectedCity,
  onSelectCity,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  ticketCount,
  showSubNav,
  userRole,
  authUser,
  events = [],
  onSelectEvent,
}) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const currentCityLabel =
    selectedCity === 'ALL' ? t.nationwide : selectedCity;

  const searchSuggestions = useMemo(() => {
    const kw = (searchQuery || '').trim().toLowerCase();
    if (!kw) return [];
    return events
      .filter((ev) => {
        const title = (ev.title || '').toLowerCase();
        const venue = (ev.venue || '').toLowerCase();
        const city = (ev.city || '').toLowerCase();
        const category = (ev.category || '').toLowerCase();
        return (
          title.includes(kw) ||
          venue.includes(kw) ||
          city.includes(kw) ||
          category.includes(kw)
        );
      })
      .slice(0, 6);
  }, [events, searchQuery]);

  const subCategories = [
    { key: 'ALL', label: t.explore },
    { key: 'Âm nhạc', label: t.liveMusic },
    { key: 'Sân khấu', label: t.stageArt },
    { key: 'Thể thao', label: t.sports },
    { key: 'Hội thảo', label: t.conference },
  ];

  return (
    <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#15803D', color: '#FFFFFF' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: '32px' } }}>
        <Toolbar
          disableGutters
          sx={{
            minHeight: 64,
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          {/* Left: Brand + Search + Nav Items */}
          <Stack direction="row" alignItems="center" spacing={2} sx={{ flex: 1, minWidth: 0 }}>
            <Box
              onClick={() => onChangeNav('explore')}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1.25,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '8px',
                  bgcolor: '#FFFFFF',
                  color: '#15803D',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ConfirmationNumberOutlinedIcon sx={{ fontSize: 20 }} />
              </Box>
              <Typography
                variant="h6"
                fontWeight={800}
                letterSpacing="-0.03em"
                color="#FFFFFF"
                sx={{ fontSize: '18px', fontFamily: '"Plus Jakarta Sans", sans-serif' }}
              >
                ticketflow
              </Typography>
            </Box>

            <ClickAwayListener onClickAway={() => setIsSearchFocused(false)}>
              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  setIsSearchFocused(false);
                  if (
                    activeNav !== 'explore' &&
                    activeNav !== 'resale' &&
                    activeNav !== 'voting' &&
                    activeNav !== 'blog'
                  ) {
                    onChangeNav('explore');
                  }
                }}
                sx={{
                  position: 'relative',
                  display: { xs: 'none', md: 'flex' },
                  alignItems: 'center',
                  bgcolor: '#FFFFFF',
                  borderRadius: '9999px',
                  pl: 2,
                  pr: 0.75,
                  py: 0.5,
                  flex: 1,
                  maxWidth: 360,
                }}
              >
                <SearchIcon sx={{ color: '#525252', fontSize: 18, mr: 1 }} />
                <InputBase
                  placeholder={t.searchPlaceholder || "Bạn tìm gì hôm nay?"}
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setIsSearchFocused(true);
                    if (
                      activeNav !== 'explore' &&
                      activeNav !== 'resale' &&
                      activeNav !== 'voting' &&
                      activeNav !== 'blog'
                    ) {
                      onChangeNav('explore');
                    }
                  }}
                  sx={{ flex: 1, fontSize: 14, color: '#121212' }}
                />
                <Button
                  size="small"
                  type="submit"
                  sx={{
                    bgcolor: '#15803D',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 600,
                    borderRadius: '9999px',
                    px: 2,
                    py: 0.75,
                    minHeight: 32,
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#166534' },
                  }}
                >
                  Tìm kiếm
                </Button>

                {isSearchFocused && searchQuery.trim().length > 0 && (
                  <Paper
                    elevation={8}
                    sx={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      left: 0,
                      right: 0,
                      zIndex: 1300,
                      bgcolor: '#1f1f23',
                      border: '1px solid #3f3f46',
                      borderRadius: '12px',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                      overflow: 'hidden',
                    }}
                  >
                    {searchSuggestions.length === 0 ? (
                      <Typography variant="body2" color="#a1a1aa" sx={{ px: 2, py: 1.5 }}>
                        Không tìm thấy sự kiện phù hợp
                      </Typography>
                    ) : (
                      <Stack divider={<Box sx={{ borderBottom: '1px solid #27272a' }} />}>
                        {searchSuggestions.map((ev) => (
                          <Box
                            key={ev.id}
                            onClick={() => {
                              setIsSearchFocused(false);
                              onSearchChange('');
                              onSelectEvent?.(ev);
                            }}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.5,
                              px: 1.75,
                              py: 1.1,
                              cursor: 'pointer',
                              '&:hover': { bgcolor: '#27272a' },
                            }}
                          >
                            <Avatar
                              variant="rounded"
                              src={ev.image || undefined}
                              sx={{ width: 44, height: 44, borderRadius: '8px', bgcolor: '#27272a', flexShrink: 0 }}
                            >
                              <ConfirmationNumberOutlinedIcon sx={{ fontSize: 18, color: '#2dc275' }} />
                            </Avatar>
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Typography variant="body2" fontWeight={700} color="#fff" noWrap>
                                {ev.title}
                              </Typography>
                              <Typography variant="caption" color="#a1a1aa" noWrap display="block">
                                {[ev.shortDate, ev.city || ev.venue].filter(Boolean).join(' · ')}
                              </Typography>
                            </Box>
                            {ev.priceFrom > 0 && (
                              <Typography variant="caption" fontWeight={700} color="#2dc275" sx={{ flexShrink: 0 }}>
                                {formatVnd(ev.priceFrom)}
                              </Typography>
                            )}
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Paper>
                )}
              </Box>
            </ClickAwayListener>

            {/* Nav items next to search */}
            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ display: { xs: 'none', md: 'flex' }, flexShrink: 0 }}>
              <Button
                size="small"
                onClick={() => onChangeNav('resale')}
                sx={{
                  color: '#fff',
                  fontWeight: activeNav === 'resale' ? 700 : 500,
                  bgcolor:
                    activeNav === 'resale' ? 'rgba(0,0,0,0.16)' : 'transparent',
                  px: 1,
                  minWidth: 'auto',
                  whiteSpace: 'nowrap',
                  borderRadius: '8px',
                }}
              >
                {t.resaleNav}
              </Button>

              <Button
                size="small"
                onClick={() => onChangeNav('voting')}
                sx={{
                  color: '#fff',
                  fontWeight: activeNav === 'voting' ? 700 : 500,
                  bgcolor:
                    activeNav === 'voting' ? 'rgba(0,0,0,0.16)' : 'transparent',
                  px: 1,
                  minWidth: 'auto',
                  whiteSpace: 'nowrap',
                  borderRadius: '8px',
                }}
              >
                {t.votingNav}
              </Button>

              <Button
                size="small"
                onClick={() => onChangeNav('blog')}
                sx={{
                  color: '#fff',
                  fontWeight: activeNav === 'blog' ? 700 : 500,
                  bgcolor:
                    activeNav === 'blog' ? 'rgba(0,0,0,0.16)' : 'transparent',
                  px: 1,
                  minWidth: 'auto',
                  whiteSpace: 'nowrap',
                  borderRadius: '8px',
                }}
              >
                {t.blogNav}
              </Button>

              <Button
                size="small"
                onClick={() => onChangeNav('tickets')}
                sx={{
                  color: '#fff',
                  fontWeight: activeNav === 'tickets' ? 700 : 500,
                  bgcolor:
                    activeNav === 'tickets' ? 'rgba(0,0,0,0.16)' : 'transparent',
                  px: 1,
                  minWidth: 'auto',
                  whiteSpace: 'nowrap',
                  borderRadius: '8px',
                }}
              >
                {t.myTickets}
                {ticketCount > 0 && (
                  <Box
                    component="span"
                    sx={{
                      ml: 0.75,
                      px: 0.75,
                      py: 0.1,
                      borderRadius: 99,
                      bgcolor: '#0f172a',
                      color: '#fff',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {ticketCount}
                  </Box>
                )}
              </Button>
            </Stack>
          </Stack>

          {/* Right: Nav Actions */}
          <Stack direction="row" alignItems="center" spacing={0.5}>

            {(userRole === 'ROLE_ADMIN' || userRole === 'ROLE_ORGANIZER') && (
              <Button
                size="small"
                onClick={() => onChangeNav('admin')}
                sx={{
                  color: '#fff',
                  fontWeight: activeNav === 'admin' ? 700 : 500,
                  bgcolor:
                    activeNav === 'admin' ? 'rgba(0,0,0,0.2)' : 'transparent',
                  px: 1.25,
                  minWidth: 'auto',
                  whiteSpace: 'nowrap',
                  borderRadius: '8px',
                  display: { xs: 'none', lg: 'inline-flex' },
                  border: '1px solid rgba(255,255,255,0.3)',
                }}
              >
                Quản trị
              </Button>
            )}

            <Button
              size="small"
              onClick={() => onChangeNav('account')}
              startIcon={
                authUser ? (
                  <Avatar
                    src={authUser.avatarUrl || undefined}
                    sx={{ width: 22, height: 22, fontSize: 11, bgcolor: '#166534', fontWeight: 700 }}
                  >
                    {authUser.name ? authUser.name.trim().slice(0, 1).toUpperCase() : 'U'}
                  </Avatar>
                ) : (
                  <PersonOutlineIcon sx={{ fontSize: 16 }} />
                )
              }
              sx={{
                color: '#fff',
                fontWeight: activeNav === 'account' ? 700 : 500,
                bgcolor:
                  activeNav === 'account' ? 'rgba(0,0,0,0.16)' : 'transparent',
                px: 1,
                minWidth: 'auto',
                whiteSpace: 'nowrap',
                borderRadius: '8px',
                display: { xs: 'none', sm: 'inline-flex' },
              }}
            >
              {authUser?.name || t.account}
            </Button>

            {/* Language Dropdown */}
            <Select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              size="small"
              startAdornment={<TranslateIcon sx={{ color: '#fff', fontSize: 16, mr: 0.5, ml: 0.5 }} />}
              sx={{
                color: '#fff',
                bgcolor: 'rgba(0,0,0,0.16)',
                borderRadius: '8px',
                '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                '&:hover .MuiOutlinedInput-notchedOutline': { border: 'none' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { border: 'none' },
                '& .MuiSelect-icon': { color: '#fff' },
                fontSize: '12px',
                fontWeight: 700,
                minWidth: 105,
                height: 32,
              }}
            >
              <MenuItem value="vi" sx={{ fontSize: '13px', fontWeight: 600 }}>🇻🇳 Tiếng Việt</MenuItem>
              <MenuItem value="en" sx={{ fontSize: '13px', fontWeight: 600 }}>🇺🇸 English</MenuItem>
            </Select>

            <Button
              size="small"
              onClick={(e) => setAnchorEl(e.currentTarget)}
              startIcon={<LocationOnOutlinedIcon sx={{ fontSize: 16 }} />}
              endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
              sx={{
                color: '#fff',
                bgcolor: 'rgba(0,0,0,0.14)',
                borderRadius: '8px',
                px: 1,
                whiteSpace: 'nowrap',
                fontSize: 12.5,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.22)' },
              }}
            >
              {currentCityLabel}
            </Button>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
            >
              {CITIES.map((city) => (
                <MenuItem
                  key={city.value}
                  selected={selectedCity === city.value}
                  onClick={() => {
                    onSelectCity(city.value);
                    setAnchorEl(null);
                  }}
                >
                  {city.value === 'ALL' ? t.allRegions : city.label}
                </MenuItem>
              ))}
            </Menu>
          </Stack>
        </Toolbar>
      </Container>

      {/* Dark Sub-Nav Category Bar */}
      {showSubNav && (
        <Box sx={{ bgcolor: '#0b0b0c', borderBottom: '1px solid #27272a', py: 1 }}>
          <Container maxWidth="lg">
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{
                overflowX: 'auto',
                '&::-webkit-scrollbar': { display: 'none' },
              }}
            >
              {subCategories.map((cat) => {
                const isActive = selectedCategory === cat.key;
                return (
                  <Button
                    key={cat.key}
                    size="small"
                    onClick={() => onSelectCategory(cat.key)}
                    sx={{
                      color: isActive ? '#FFFFFF' : '#94a3b8',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: 13,
                      whiteSpace: 'nowrap',
                      px: 2,
                      py: 0.75,
                      minWidth: 'auto',
                      borderRadius: '9999px',
                      bgcolor: isActive ? '#15803D' : 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid',
                      borderColor: isActive ? '#166534' : 'rgba(255, 255, 255, 0.08)',
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: isActive ? '#166534' : 'rgba(255, 255, 255, 0.12)',
                        color: '#FFFFFF',
                      },
                    }}
                  >
                    {cat.label}
                  </Button>
                );
              })}
            </Stack>
          </Container>
        </Box>
      )}
    </AppBar>
  );
}
