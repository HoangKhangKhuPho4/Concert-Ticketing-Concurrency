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
  Modal,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  ConfirmationNumberOutlined,
  EventAvailableOutlined,
  AssessmentOutlined,
  AddCircleOutlineOutlined,
  QrCode2Outlined,
  CheckCircleOutlined,
  TrendingUpOutlined,
  AttachMoneyOutlined,
  PeopleOutlined,
  CloseOutlined,
} from '@mui/icons-material';
import { formatVnd } from '../data/events';
import { bookingApi } from '../api/booking';

export default function AdminDashboardPage({ onNavigateHome, userRole }) {
  const [tab, setTab] = useState(0); // 0: Events & Create, 1: Batch Tickets, 2: Analytics
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Event Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Âm nhạc');
  const [venueId, setVenueId] = useState(1);
  const [organizerId, setOrganizerId] = useState(1);
  const [startDate, setStartDate] = useState('2026-12-30T19:30');
  const [endDate, setEndDate] = useState('2026-12-30T22:30');
  const [imageUrl, setImageUrl] = useState('https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80');
  const [featured, setFeatured] = useState(true);
  const [lineupInput, setLineupInput] = useState('HIEUTHUHAI, Rhyder');

  // Batch Ticket Generator state
  const [selectedEventId, setSelectedEventId] = useState('');
  const [ticketType, setTicketType] = useState('VIP SEATED');
  const [ticketSubtitle, setTicketSubtitle] = useState('Khu vực trung tâm');
  const [seatPrefix, setSeatPrefix] = useState('VIP');
  const [startNumber, setStartNumber] = useState(1);
  const [endNumber, setEndNumber] = useState(100);
  const [price, setPrice] = useState(1500000);
  const [genResult, setGenResult] = useState(null);

  // Analytics state
  const [analyticsEventId, setAnalyticsEventId] = useState('');
  const [analyticsData, setAnalyticsData] = useState(null);

  const fetchEvents = async () => {
    try {
      const res = await bookingApi.list({ size: 50 });
      setEvents(res?.content || []);
      if (res?.content?.length > 0 && !selectedEventId) {
        setSelectedEventId(res.content[0].id);
        setAnalyticsEventId(res.content[0].id);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách sự kiện');
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const lineup = lineupInput.split(',').map(s => s.trim()).filter(Boolean);
      await bookingApi.createEvent({
        venueId: Number(venueId),
        organizerId: Number(organizerId),
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        imageUrl: imageUrl.trim(),
        featured,
        lineup,
      });
      setSuccess('Tạo sự kiện thành công! Cache đã được làm mới.');
      setTitle('');
      setDescription('');
      fetchEvents();
    } catch (err) {
      setError(err.message || 'Không thể tạo sự kiện');
    } finally {
      setLoading(false);
    }
  };

  const handleBatchGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setGenResult(null);
    setLoading(true);
    try {
      const res = await bookingApi.batchGenerateTickets(selectedEventId, {
        ticketType: ticketType.trim(),
        ticketSubtitle: ticketSubtitle.trim(),
        seatPrefix: seatPrefix.trim(),
        startNumber: Number(startNumber),
        endNumber: Number(endNumber),
        price: Number(price),
      });
      setGenResult(res);
      setSuccess(`Sinh thành công ${res.generatedCount} vé cho sự kiện!`);
    } catch (err) {
      setError(err.message || 'Không thể sinh vé hàng loạt');
    } finally {
      setLoading(false);
    }
  };

  const handleFetchAnalytics = async (evId) => {
    const id = evId || analyticsEventId;
    if (!id) return;
    setError('');
    setLoading(true);
    try {
      const data = await bookingApi.getAnalytics(id);
      setAnalyticsData(data);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu thống kê');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (analyticsEventId && tab === 2) {
      handleFetchAnalytics(analyticsEventId);
    }
  }, [analyticsEventId, tab]);

  if (userRole === 'ROLE_USER') {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          Bạn không có quyền truy cập Cổng quản trị Ban tổ chức (Yêu cầu quyền ADMIN hoặc ORGANIZER).
        </Alert>
        <Button variant="contained" onClick={onNavigateHome}>
          Quay về trang chủ
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="primary.main">
              Cổng Quản Trị Ban Tổ Chức (Admin / Organizer)
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Quản lý sự kiện, sinh vé tự động hàng loạt và theo dõi doanh thu thời gian thực
            </Typography>
          </Box>
          <Button variant="outlined" onClick={onNavigateHome}>
            Quay lại trang chủ
          </Button>
        </Stack>

        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" onClose={() => setSuccess('')}>{success}</Alert>}

        <Paper sx={{ borderRadius: '16px' }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', px: 2, pt: 1 }}>
            <Tab icon={<EventAvailableOutlined />} label="1. Danh sách & Tạo sự kiện" iconPosition="start" sx={{ fontWeight: 600 }} />
            <Tab icon={<QrCode2Outlined />} label="2. Sinh vé tự động hàng loạt" iconPosition="start" sx={{ fontWeight: 600 }} />
            <Tab icon={<AssessmentOutlined />} label="3. Thống kê & Doanh thu" iconPosition="start" sx={{ fontWeight: 600 }} />
          </Tabs>

          {/* TAB 0: Events & Create */}
          {tab === 0 && (
            <Box sx={{ p: 3 }}>
              <Grid container spacing={4}>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Card variant="outlined" sx={{ p: 3, borderRadius: '16px' }}>
                    <Typography variant="h6" fontWeight={700} gutterBottom>
                      Tạo sự kiện mới
                    </Typography>
                    <Box component="form" onSubmit={handleCreateEvent} sx={{ mt: 2 }}>
                      <Stack spacing={2}>
                        <TextField
                          label="Tên sự kiện"
                          required
                          size="small"
                          fullWidth
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                        />
                        <TextField
                          label="Mô tả"
                          multiline
                          rows={2}
                          size="small"
                          fullWidth
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                        />
                        <TextField
                          label="Thể loại"
                          required
                          size="small"
                          fullWidth
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                        />
                        <Stack direction="row" spacing={2}>
                          <TextField
                            label="Venue ID"
                            type="number"
                            size="small"
                            fullWidth
                            value={venueId}
                            onChange={(e) => setVenueId(e.target.value)}
                          />
                          <TextField
                            label="Organizer ID"
                            type="number"
                            size="small"
                            fullWidth
                            value={organizerId}
                            onChange={(e) => setOrganizerId(e.target.value)}
                          />
                        </Stack>
                        <TextField
                          label="Thời gian bắt đầu"
                          type="datetime-local"
                          size="small"
                          fullWidth
                          InputLabelProps={{ shrink: true }}
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                        />
                        <TextField
                          label="Thời gian kết thúc"
                          type="datetime-local"
                          size="small"
                          fullWidth
                          InputLabelProps={{ shrink: true }}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                        />
                        <TextField
                          label="URL Ảnh bìa"
                          size="small"
                          fullWidth
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                        />
                        <TextField
                          label="Danh sách nghệ sĩ (cách nhau bởi dấu phẩy)"
                          size="small"
                          fullWidth
                          value={lineupInput}
                          onChange={(e) => setLineupInput(e.target.value)}
                        />
                        <Button
                          type="submit"
                          variant="contained"
                          disabled={loading}
                          startIcon={<AddCircleOutlineOutlined />}
                          sx={{ mt: 1 }}
                        >
                          Tạo sự kiện
                        </Button>
                      </Stack>
                    </Box>
                  </Card>
                </Grid>

                <Grid size={{ xs: 12, md: 7 }}>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    Danh sách sự kiện hiện có ({events.length})
                  </Typography>
                  <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 500, borderRadius: '12px' }}>
                    <Table stickyHeader size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>ID</TableCell>
                          <TableCell>Tên sự kiện</TableCell>
                          <TableCell>Thể loại</TableCell>
                          <TableCell>Địa điểm</TableCell>
                          <TableCell>Trạng thái</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {events.map((ev) => (
                          <TableRow key={ev.id} hover>
                            <TableCell>{ev.id}</TableCell>
                            <TableCell fontWeight={600}>{ev.title}</TableCell>
                            <TableCell>{ev.category}</TableCell>
                            <TableCell>{ev.venue?.name || ev.venueName}</TableCell>
                            <TableCell>
                              <Chip label={ev.status || 'UPCOMING'} color="success" size="small" />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              </Grid>
            </Box>
          )}

          {/* TAB 1: Batch Ticket Generator */}
          {tab === 1 && (
            <Box sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
              <Card variant="outlined" sx={{ p: 3, borderRadius: '16px' }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Công cụ sinh vé / ghế ngồi tự động hàng loạt
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Hệ thống sử dụng JDBC Batch Update để sinh hàng nghìn vé một cách tối ưu, tránh trùng lặp ghế (uk_tickets_event_seat).
                </Typography>
                <Box component="form" onSubmit={handleBatchGenerate} sx={{ mt: 2 }}>
                  <Stack spacing={2.5}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Chọn sự kiện</InputLabel>
                      <Select
                        value={selectedEventId}
                        label="Chọn sự kiện"
                        onChange={(e) => setSelectedEventId(e.target.value)}
                      >
                        {events.map((ev) => (
                          <MenuItem key={ev.id} value={ev.id}>
                            #{ev.id} - {ev.title}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <TextField
                      label="Hạng vé (Ticket Type)"
                      required
                      size="small"
                      fullWidth
                      value={ticketType}
                      onChange={(e) => setTicketType(e.target.value)}
                      placeholder="VD: VIP SEATED hoặc GA STANDING"
                    />

                    <TextField
                      label="Mô tả phụ (Subtitle)"
                      size="small"
                      fullWidth
                      value={ticketSubtitle}
                      onChange={(e) => setTicketSubtitle(e.target.value)}
                    />

                    <Stack direction="row" spacing={2}>
                      <TextField
                        label="Tiền tố ghế (Prefix)"
                        required
                        size="small"
                        fullWidth
                        value={seatPrefix}
                        onChange={(e) => setSeatPrefix(e.target.value)}
                        placeholder="VD: A hoặc VIP"
                      />
                      <TextField
                        label="Giá vé (VNĐ)"
                        type="number"
                        required
                        size="small"
                        fullWidth
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                      />
                    </Stack>

                    <Stack direction="row" spacing={2}>
                      <TextField
                        label="Từ số"
                        type="number"
                        required
                        size="small"
                        fullWidth
                        value={startNumber}
                        onChange={(e) => setStartNumber(e.target.value)}
                      />
                      <TextField
                        label="Đến số"
                        type="number"
                        required
                        size="small"
                        fullWidth
                        value={endNumber}
                        onChange={(e) => setEndNumber(e.target.value)}
                      />
                    </Stack>

                    <Button
                      type="submit"
                      variant="contained"
                      disabled={loading || !selectedEventId}
                      size="large"
                      startIcon={<QrCode2Outlined />}
                    >
                      Sinh vé hàng loạt
                    </Button>
                  </Stack>
                </Box>

                {genResult && (
                  <Alert severity="success" sx={{ mt: 3 }}>
                    Đã sinh thành công <strong>{genResult.generatedCount}</strong> vé cho sự kiện #{genResult.eventId}. Cache Redis đã được dọn dẹp.
                  </Alert>
                )}
              </Card>
            </Box>
          )}

          {/* TAB 2: Analytics Dashboard */}
          {tab === 2 && (
            <Box sx={{ p: 3 }}>
              <Stack direction="row" spacing={2} alignItems="center" mb={3} maxWidth={400}>
                <FormControl fullWidth size="small">
                  <InputLabel>Chọn sự kiện xem thống kê</InputLabel>
                  <Select
                    value={analyticsEventId}
                    label="Chọn sự kiện xem thống kê"
                    onChange={(e) => {
                      setAnalyticsEventId(e.target.value);
                      handleFetchAnalytics(e.target.value);
                    }}
                  >
                    {events.map((ev) => (
                      <MenuItem key={ev.id} value={ev.id}>
                        #{ev.id} - {ev.title}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button variant="outlined" onClick={() => handleFetchAnalytics(analyticsEventId)}>
                  Tải lại
                </Button>
              </Stack>

              {analyticsData ? (
                <Stack spacing={3}>
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Card sx={{ p: 2.5, bgcolor: 'primary.main', color: 'white', borderRadius: '16px' }}>
                        <Typography variant="body2" sx={{ opacity: 0.85 }}>Tổng doanh thu (PAID)</Typography>
                        <Typography variant="h5" fontWeight={800} sx={{ mt: 1 }}>
                          {formatVnd(analyticsData.totalRevenue)}
                        </Typography>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Card sx={{ p: 2.5, borderRadius: '16px' }} variant="outlined">
                        <Typography variant="body2" color="text.secondary">Đơn hàng thành công</Typography>
                        <Typography variant="h5" fontWeight={800} sx={{ mt: 1 }}>
                          {analyticsData.totalSuccessfulOrders}
                        </Typography>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Card sx={{ p: 2.5, borderRadius: '16px' }} variant="outlined">
                        <Typography variant="body2" color="text.secondary">Vé còn trống (AVAILABLE)</Typography>
                        <Typography variant="h5" fontWeight={800} sx={{ mt: 1, color: 'success.main' }}>
                          {analyticsData.availableCount}
                        </Typography>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                      <Card sx={{ p: 2.5, borderRadius: '16px' }} variant="outlined">
                        <Typography variant="body2" color="text.secondary">Vé đã bán (SOLD)</Typography>
                        <Typography variant="h5" fontWeight={800} sx={{ mt: 1, color: 'info.main' }}>
                          {analyticsData.soldCount}
                        </Typography>
                      </Card>
                    </Grid>
                  </Grid>

                  <Card variant="outlined" sx={{ p: 3, borderRadius: '16px' }}>
                    <Typography variant="h6" fontWeight={700} gutterBottom>
                      Chi tiết doanh thu theo hạng vé (Tier Breakdown)
                    </Typography>
                    <TableContainer component={Paper} variant="outlined" sx={{ mt: 2 }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Hạng vé (Ticket Type)</TableCell>
                            <TableCell align="right">Đã bán</TableCell>
                            <TableCell align="right">Tổng số lượng</TableCell>
                            <TableCell align="right">Doanh thu</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {analyticsData.tierBreakdowns?.map((tier, idx) => (
                            <TableRow key={idx} hover>
                              <TableCell fontWeight={600}>{tier.ticketType}</TableCell>
                              <TableCell align="right">{tier.soldTickets}</TableCell>
                              <TableCell align="right">{tier.totalTickets}</TableCell>
                              <TableCell align="right" fontWeight={700} color="primary.main">
                                {formatVnd(tier.revenue)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Card>
                </Stack>
              ) : (
                <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderRadius: '16px' }}>
                  <Typography color="text.secondary">Chọn sự kiện để xem thống kê phân tích doanh thu.</Typography>
                </Paper>
              )}
            </Box>
          )}
        </Paper>
      </Stack>
    </Container>
  );
}