import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  Chip,
  Container,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import Navbar from './components/Navbar';
import HomeExploreView from './components/HomeExploreView';
import EventDetailPage from './components/EventDetailPage';
import SeatSelectionPage from './components/SeatSelectionPage';
import BookingQuestionsPage from './components/BookingQuestionsPage';
import CheckoutPage from './components/CheckoutPage';
import BookingSuccessPage from './components/BookingSuccessPage';
import BookingModal from './components/BookingModal';
import AccountPage from './components/AccountPage';
import OrganizerCenterPage from './components/OrganizerCenterPage';
import ResalePage from './components/ResalePage';
import VotingPage from './components/VotingPage';
import BlogPage from './components/BlogPage';
import AdminDashboardPage from './components/AdminDashboardPage';
import Footer from './components/Footer';
import AuthDialog from './components/AuthDialog';
import { authApi } from './api/auth';
import { bookingApi } from './api/booking';
import { INITIAL_RESALE_EVENTS, formatVnd } from './data/events';
import { useLanguage } from './i18n/LanguageContext';

function mapBackendEvent(ev) {
  const start = ev.startDate ? new Date(ev.startDate) : null;
  const end = ev.endDate ? new Date(ev.endDate) : null;
  const dateDisplay = start
    ? start.toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })
    : '';
  const dateTitle = start
    ? start.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  const shortDate = start
    ? start.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
  const timeRange =
    start && end
      ? `${start.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
      : '';

  const tiers = (ev.tiers || []).map((t) => ({
    id: t.id || t.name,
    name: t.name,
    subtitle: t.subtitle || '',
    price: Number(t.price),
    available: t.availableQuantity,
    statusType: t.availabilityStatus,
    statusLabel: t.availabilityStatus === 'SOLD_OUT' ? 'Đã bán hết' : t.availabilityStatus === 'LOW' ? 'Sắp hết vé' : 'Còn vé',
    selectionMode: 'GA',
  }));

  const hasLow = tiers.some((t) => t.statusType === 'LOW');
  const allSoldOut = tiers.length > 0 && tiers.every((t) => t.available <= 0);
  const status = allSoldOut ? 'SOLD_OUT' : hasLow ? 'LOW' : 'AVAILABLE';
  const statusLabel = status === 'SOLD_OUT' ? 'Hết vé' : status === 'LOW' ? 'Sắp hết vé' : 'Còn vé';

  return {
    id: ev.id,
    title: ev.title,
    description: ev.description || '',
    category: ev.category,
    categoryLabel: ev.category,
    status,
    statusLabel,
    featured: ev.featured,
    hotRank: ev.hotRank,
    image: ev.imageUrl || 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80',
    startDate: ev.startDate,
    endDate: ev.endDate,
    dateDisplay,
    dateTitle,
    shortDate,
    timeRange,
    venue: ev.venue ? `${ev.venue.name}, ${ev.venue.city}` : '',
    venueName: ev.venue?.name || '',
    venueArea: ev.venue?.address || '',
    city: ev.venue?.city || '',
    organizer: ev.organizer
      ? {
          initials: ev.organizer.name?.slice(0, 2).toUpperCase() || 'TF',
          name: ev.organizer.name,
          verified: true,
          subtitle: ev.organizer.contactEmail || 'Ban tổ chức chính thức',
        }
      : null,
    priceFrom: ev.priceFrom != null ? Number(ev.priceFrom) : null,
    lineup: ev.lineup || [],
    tiers,
    sessions: ev.sessions || [],
  };
}

function toUserProfile(user) {
  return {
    fullName: user.name || '',
    phoneCountryCode: user.phoneCountryCode || '+84',
    phoneNumber: user.phoneNumber || '',
    email: user.email || '',
    dob: user.dateOfBirth || '',
    gender: user.gender || '',
    avatarUrl: user.avatarUrl || '',
  };
}

export default function App() {
  const { t } = useLanguage();
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [resaleEvents, setResaleEvents] = useState(INITIAL_RESALE_EVENTS);
  const [organizerEvents, setOrganizerEvents] = useState([]);
  const [activeNav, setActiveNav] = useState('explore');
  const [accountTab, setAccountTab] = useState('profile');
  const [category, setCategory] = useState('ALL');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [search, setSearch] = useState('');
  const [myTickets, setMyTickets] = useState([]);
  const [userProfile, setUserProfile] = useState({
    fullName: '',
    phoneCountryCode: '+84',
    phoneNumber: '',
    email: '',
    dob: '',
    gender: '',
    avatarUrl: '',
  });
  const [detailEventId, setDetailEventId] = useState(null);
  const [seatSelectState, setSeatSelectState] = useState({ eventId: null });
  const [seatInventory, setSeatInventory] = useState(null);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState('');
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0);
  const [pendingHoldPayload, setPendingHoldPayload] = useState(null);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [checkoutData, setCheckoutData] = useState(null);
  const [checkoutStep, setCheckoutStep] = useState('questions');
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const [savedEventIds, setSavedEventIds] = useState([]);
  const [bookingState, setBookingState] = useState({ eventId: null, tierId: null });
  const [toast, setToast] = useState({ open: false, message: '' });
  const [authOpen, setAuthOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  // Fetch events from real backend database
  useEffect(() => {
    let cancelled = false;
    setEventsLoading(true);
    (async () => {
      try {
        const params = { size: 100 };
        if (category !== 'ALL') params.category = category;
        if (selectedCity !== 'ALL') params.city = selectedCity;
        if (search.trim()) params.keyword = search.trim();
        const res = await bookingApi.list(params);
        if (!cancelled && res?.content) {
          setEvents(res.content.map(mapBackendEvent));
        }
      } catch (err) {
        console.error('Failed to load events from backend:', err);
      } finally {
        if (!cancelled) setEventsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [category, selectedCity, search]);

  useEffect(() => {
    const localEvent = events.find((event) => event.id === seatSelectState.eventId);
    if (!localEvent) {
      setSeatInventory(null);
      setInventoryError('');
      setInventoryLoading(false);
      return undefined;
    }

    let cancelled = false;
    setSeatInventory(null);
    setInventoryError('');
    setInventoryLoading(true);
    (async () => {
      try {
        const backendEvent = await bookingApi.findEventByTitle(localEvent.title);
        const inventory = await bookingApi.inventory(backendEvent.id);
        if (!cancelled) {
          setSeatInventory({
            localEventId: localEvent.id,
            backendEvent,
            inventory,
          });
        }
      } catch (error) {
        if (!cancelled) setInventoryError(error.message);
      } finally {
        if (!cancelled) setInventoryLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [events, seatSelectState.eventId, inventoryRefreshKey]);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        let response = null;
        const storedToken = localStorage.getItem('ticketflow_access_token');
        if (storedToken) {
          try {
            response = await authApi.me();
          } catch {
            localStorage.removeItem('ticketflow_access_token');
            try {
              const refreshed = await authApi.refresh();
              localStorage.setItem('ticketflow_access_token', refreshed.accessToken);
              response = refreshed.user;
            } catch {
              // Guest or expired refresh token
            }
          }
        }
        if (response) {
          setAuthUser(response);
          setUserProfile(toUserProfile(response));
          const myBookings = await bookingApi.getMyBookings('ALL');
          setMyTickets(myBookings);
        }
      } catch {
        localStorage.removeItem('ticketflow_access_token');
      }
    };
    restoreSession();
  }, []);
  // Verify Stripe session and poll booking status after Checkout redirects back with ?payment=success
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const paymentStatus = queryParams.get('payment');
    const bookingIdParam = queryParams.get('bookingId');
    const sessionIdParam = queryParams.get('session_id');
    if (paymentStatus !== 'success' || !bookingIdParam) return;

    let isCancelled = false;
    const pollBookingStatus = async (retriesLeft = 8) => {
      if (isCancelled) return;
      try {
        if (sessionIdParam) {
          await bookingApi.verifyStripeSession(Number(bookingIdParam), sessionIdParam).catch(() => null);
        }
        const b = await bookingApi.get(bookingIdParam);
        const status = b?.status || b?.bookingStatus;
        if (status === 'PAID' || status === 'SUCCESS') {
          const updatedBookings = await bookingApi.getMyBookings('ALL').catch(() => null);
          if (updatedBookings && !isCancelled) {
            setMyTickets(updatedBookings);
          }
          setBookingConfirmation({
            orderCode: `#TFL-${b.bookingId || bookingIdParam}`,
            items: [],
            quantity: b.ticketIds?.length || 1,
            finalTotal: b.totalAmount || 0,
            paymentMethod: 'stripe',
            recipient: { fullName: b.userName || 'Khách hàng', email: b.userEmail || '', phone: '' },
            event: { title: b.eventTitle || 'Sự kiện âm nhạc', venue: b.venueName || '', dateDisplay: b.startDate || '' }
          });
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
      } catch {
        // Retry while webhook or auth session settles
      }
      if (retriesLeft > 0 && !isCancelled) {
        setTimeout(() => pollBookingStatus(retriesLeft - 1), 1500);
      }
    };
    pollBookingStatus(8);
    return () => { isCancelled = true; };
  }, []);

  // Keep AccountPage myTickets synchronized with backend when opening Account tab
  useEffect(() => {
    if (!authUser || activeNav !== 'account') return;
    bookingApi.getMyBookings('ALL').then((rows) => {
      if (rows) setMyTickets(rows);
    }).catch(() => {});
  }, [authUser, activeNav]);

  // Server-side filtering: when any filter is active, we refetch
  // For display, we just use the events state directly (which is already filtered by backend)
  const isFiltering = category !== 'ALL' || selectedCity !== 'ALL' || search.trim().length > 0;

  // On client side we don't need additional filtering since backend handles it
  // But we keep the memo for any UI-specific derived data
  const filteredEvents = useMemo(() => events, [events]);

  const activeDetailEvent = useMemo(
    () => events.find((e) => e.id === detailEventId) || null,
    [events, detailEventId]
  );
  const isDetailViewOpen =
    activeNav === 'explore' &&
    Boolean(activeDetailEvent) &&
    !seatSelectState.eventId &&
    !checkoutData &&
    !bookingConfirmation;

  const activeSeatEvent = useMemo(
    () => events.find((e) => e.id === seatSelectState.eventId) || null,
    [events, seatSelectState.eventId]
  );
  const ticketSelectionEvent = useMemo(() => {
    if (!activeSeatEvent || seatInventory?.localEventId !== activeSeatEvent.id) {
      return activeSeatEvent;
    }
    const backendEvent = seatInventory.backendEvent;
    const venue = backendEvent.venue;
    const tiers = seatInventory.inventory.tiers.map((tier) => {
      const localTier = activeSeatEvent.tiers?.find((item) => item.name === tier.name);
      const hasSeats = tier.tickets.some((ticket) => Boolean(ticket.seatCode));
      return {
        id: tier.name,
        name: tier.name,
        subtitle: tier.subtitle || localTier?.subtitle || '',
        price: Number(tier.price),
        available: tier.availableQuantity,
        selectionMode:
          localTier?.selectionMode === 'SEATED' && hasSeats
            ? 'SEATED'
            : localTier?.selectionMode === 'SEATED'
            ? 'GA'
            : localTier?.selectionMode || (hasSeats ? 'SEATED' : 'GA'),
      };
    });
    const dateDisplay = backendEvent.startDate
      ? new Date(backendEvent.startDate).toLocaleString('vi-VN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : activeSeatEvent.dateDisplay;
    return {
      ...activeSeatEvent,
      id: backendEvent.id,
      title: backendEvent.title,
      dateDisplay,
      venue: [venue?.name, venue?.city].filter(Boolean).join(', '),
      venueName: venue?.name || activeSeatEvent.venueName,
      image: backendEvent.imageUrl || activeSeatEvent.image,
      tiers,
    };
  }, [activeSeatEvent, seatInventory]);
  const isTicketSelectionViewOpen =
    activeNav === 'explore' &&
    Boolean(activeSeatEvent) &&
    !checkoutData &&
    !bookingConfirmation;
  const isBookingQuestionsViewOpen =
    activeNav === 'explore' &&
    Boolean(checkoutData) &&
    checkoutStep === 'questions';
  const isFullBleedContent =
    isDetailViewOpen || isTicketSelectionViewOpen || isBookingQuestionsViewOpen;

  const activeBookingEvent = useMemo(
    () => events.find((e) => e.id === bookingState.eventId) || null,
    [events, bookingState.eventId]
  );

  const handleOpenDetail = (ev) => {
    setDetailEventId(ev.id);
    setSeatSelectState({ eventId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSeatSelection = (ev) => {
    releaseCheckoutHold();
    setSeatSelectState({ eventId: ev.id });
    setCheckoutData(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const reserveSelectedTickets = async (payload) => {
    setBookingBusy(true);
    try {
      let hold = await bookingApi.hold({
        eventId: payload.event.id,
        ticketIds: payload.ticketIds,
      });
      if (!hold.bookingId && hold.bookingReference) {
        for (let attempt = 0; attempt < 10; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 150));
          const resolved = await bookingApi.getByReference(hold.bookingReference);
          if (resolved?.bookingId) {
            hold = resolved;
            break;
          }
        }
      }
      if (!hold.bookingId) {
        throw new Error('Hệ thống đang xử lý đơn hàng, vui lòng thử lại sau giây lát.');
      }
      const expiresAt = new Date(hold.expiresAt);
      const initialSeconds = Math.max(
        0,
        Math.ceil((expiresAt.getTime() - Date.now()) / 1000)
      );
      setCheckoutData({
        ...payload,
        bookingId: hold.bookingId,
        bookingReference: hold.bookingReference,
        bookingTotal: Number(hold.totalAmount),
        bookingExpiresAt: hold.expiresAt,
        initialSeconds,
      });
      setCheckoutStep('questions');
      setToast({ open: true, message: 'Backend đã giữ vé trong 10 phút.' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setBookingBusy(false);
    }
  };

  const handleProceedToCheckout = async (payload) => {
    if (!authUser) {
      setPendingHoldPayload(payload);
      setAuthOpen(true);
      return;
    }
    try {
      await reserveSelectedTickets(payload);
    } catch (error) {
      setToast({
        open: true,
        severity: 'error',
        message: error.message || 'Không thể giữ vé.',
      });
      setInventoryRefreshKey((key) => key + 1);
    }
  };

  const handleContinueToPayment = async (bookingQuestions) => {
    if (!checkoutData?.bookingId) return;
    setBookingBusy(true);
    try {
      const paymentAttempt = await bookingApi.checkout(checkoutData.bookingId);
      const expiresAt = new Date(paymentAttempt.expiresAt);
      setCheckoutData((current) => ({
        ...current,
        bookingQuestions,
        paymentAttempt,
        initialSeconds: Math.max(
          0,
          Math.ceil((expiresAt.getTime() - Date.now()) / 1000)
        ),
      }));
      setCheckoutStep('payment');
    } catch (error) {
      setToast({
        open: true,
        severity: 'error',
        message: error.message || 'Không thể bắt đầu thanh toán.',
      });
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCancelBooking = async () => {
    const bookingId = checkoutData?.bookingId;
    if (bookingId) {
      setBookingBusy(true);
      try {
        await bookingApi.cancel(bookingId);
      } catch (error) {
        setToast({
          open: true,
          severity: 'error',
          message: `Không hủy được hold trên máy chủ: ${error.message}. Hold sẽ tự hết hạn.`,
        });
      } finally {
        setBookingBusy(false);
      }
    }
    setCheckoutData(null);
    setCheckoutStep('questions');
    setInventoryRefreshKey((key) => key + 1);
  };

  const releaseCheckoutHold = () => {
    const bookingId = checkoutData?.bookingId;
    if (!bookingId) return;
    bookingApi.cancel(bookingId).catch((error) => {
      setToast({
        open: true,
        severity: 'error',
        message: `Không hủy được hold trên máy chủ: ${error.message}. Hold sẽ tự hết hạn.`,
      });
    });
  };

  const handleCompletePayment = async ({
    event,
    tier,
    items,
    tierLabel,
    quantity,
    paymentMethod,
    recipient,
    bookingQuestions,
  }) => {
    const paymentAttempt = checkoutData?.paymentAttempt;
    if (!checkoutData?.bookingId || !paymentAttempt?.idempotencyKey) {
      throw new Error('Không tìm thấy phiên thanh toán hợp lệ.');
    }
    let result;
    if (paymentMethod === 'stripe') {
      try {
        const res = await bookingApi.createStripeIntent(checkoutData.bookingId, 'vnd');
        if (res.checkoutUrl) {
          // CHUYỂN HƯỚNG SANG TRANG THANH TOÁN THẬT CỦA STRIPE
          window.location.href = res.checkoutUrl;
          return; // Dừng xử lý tại đây để trình duyệt chuyển trang
        }
      } catch (err) {
        if (err.message && err.message.includes('Stripe API key')) {
          throw new Error('Chưa cấu hình Stripe API Key trên backend. Vui lòng cấu hình STRIPE_SECRET_KEY hoặc chọn Thanh toán mô phỏng.');
        }
        throw err;
      }
    } else {
      result = await bookingApi.completeMockPayment(
        checkoutData.bookingId,
        paymentAttempt.idempotencyKey
      );
    }
    if (result.bookingStatus !== 'PAID' || result.paymentStatus !== 'SUCCESS') {
      throw new Error(
        result.paymentStatus === 'CONFLICT'
          ? 'Thanh toán bị xung đột với tồn kho. Vui lòng liên hệ hỗ trợ; không tạo vé.'
          : 'Backend chưa xác nhận thanh toán.'
      );
    }
    const confirmedBooking = await bookingApi.get(checkoutData.bookingId);
    if (confirmedBooking.status !== 'PAID') {
      throw new Error('Chưa thể xác minh trạng thái PAID từ backend.');
    }

    const orderCode = `#TFL-${confirmedBooking.bookingId}`;
    const purchasedItems = items.map((item) => ({
      ...item,
      ticketIds: item.ticketIds || [],
    }));
    const qrTickets = purchasedItems.flatMap((item) =>
      Array.from({ length: item.quantity }, (_, index) => {
        const ticketId = item.ticketIds[index];
        return {
          id: ticketId,
          tierName: item.tier.name,
          seatCode: item.seatIds?.[index] || null,
          price: item.tier.price,
          status: 'PAID',
          qrValue: `${orderCode}-${ticketId}`,
        };
      })
    );
    const totalPaid = Number(confirmedBooking.totalAmount);
    const purchasedTicket = {
      id: confirmedBooking.bookingId,
      bookingId: confirmedBooking.bookingId,
      orderCode,
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.dateDisplay || event.dateTitle,
      eventImage: event.image,
      tierName: tierLabel,
      items: purchasedItems,
      qrTickets,
      quantity,
      subtotal: totalPaid,
      serviceFee: 0,
      discount: 0,
      total: totalPaid,
      paymentMethod,
      paidAt: new Date().toISOString(),
      venue: event.venue,
      statusLabel: 'Đã xác nhận (thanh toán mô phỏng)',
      recipientName: recipient.fullName,
      recipientEmail: recipient.email,
      recipientPhone: recipient.phone,
      bookingQuestions,
      isMock: true,
    };
    setMyTickets((prev) => [purchasedTicket, ...prev]);
    bookingApi.getMyBookings('ALL').then((rows) => {
      if (rows) setMyTickets(rows);
    }).catch(() => {});
    setBookingConfirmation({
      orderCode,
      event,
      items: purchasedItems,
      bookingQuestions,
      tierLabel,
      quantity,
      finalTotal: totalPaid,
      paymentMethod,
      recipient,
      isMock: true,
    });
    setCheckoutData(null);
    setCheckoutStep('questions');
    setSeatSelectState({ eventId: null });
    setDetailEventId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setToast({
      open: true,
      message: `Backend xác nhận đơn ${orderCode} · ${formatVnd(totalPaid)} (mô phỏng).`,
    });
  };

  const handleToggleSave = (eventId) => {
    setSavedEventIds((prev) => {
      const exists = prev.includes(eventId);
      setToast({
        open: true,
        message: exists ? 'Đã bỏ lưu sự kiện' : 'Đã lưu sự kiện vào danh sách yêu thích!',
      });
      return exists ? prev.filter((id) => id !== eventId) : [...prev, eventId];
    });
  };

  const handleShareEvent = async (event) => {
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Ignore clipboard permission errors
    }
    setToast({
      open: true,
      message: `Đã sao chép liên kết "${event.title}"!`,
    });
  };

  const handleConfirmBooking = (event, tier, quantity) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id !== event.id
          ? ev
          : {
              ...ev,
              tiers: ev.tiers.map((t) =>
                t.id === tier.id ? { ...t, available: t.available - quantity } : t
              ),
            }
      )
    );
    setMyTickets((prev) => [
      {
        id: Date.now(),
        eventTitle: event.title,
        tierName: tier.name,
        quantity,
        total: tier.price * quantity,
        venue: event.venue,
      },
      ...prev,
    ]);
    setBookingState({ eventId: null, tierId: null });
    setToast({
      open: true,
      message: `Đã giữ ${quantity} vé ${tier.name} trong 10 phút!`,
    });
  };

  const handleAuthenticated = async (response) => {
    localStorage.setItem('ticketflow_access_token', response.accessToken);
    setAuthUser(response.user);
    setUserProfile(toUserProfile(response.user));
    if (pendingHoldPayload) {
      setActiveNav('explore');
      await reserveSelectedTickets(pendingHoldPayload);
      setPendingHoldPayload(null);
      return;
    }
    setActiveNav('account');
    setToast({ open: true, message: 'Đăng nhập thành công' });
  };

  if (activeNav === 'organizer') {
    return (
      <>
        <OrganizerCenterPage
          profile={userProfile}
          organizerEvents={organizerEvents}
          onCreateEvent={(newEv) => {
            setOrganizerEvents((prev) => [newEv, ...prev]);
            setToast({ open: true, message: t.orgEventCreated });
          }}
          onNavigateHome={() => setActiveNav('explore')}
          onNavigateAccount={() => setActiveNav('account')}
        />
        <Snackbar
          open={toast.open}
          autoHideDuration={toast.severity === 'error' ? 6000 : 3000}
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            severity={toast.severity || 'success'}
            variant="filled"
            onClose={() => setToast((prev) => ({ ...prev, open: false }))}
            sx={{ maxWidth: '450px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      </>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
      }}
    >
      <Navbar
        activeNav={activeNav === 'account' && accountTab === 'orders' ? 'tickets' : activeNav}
        userRole={authUser?.role}
        authUser={authUser}
        events={events}
        onSelectEvent={(ev) => {
          releaseCheckoutHold();
          setActiveNav('explore');
          handleOpenDetail(ev);
        }}

        onChangeNav={(nav) => {
          if ((nav === 'account' || nav === 'tickets') && !authUser) {
            setAuthOpen(true);
            return;
          }
          releaseCheckoutHold();
          if (nav === 'tickets') {
            setActiveNav('account');
            setAccountTab('orders');
          } else {
            if (nav === 'account') setAccountTab('profile');
            setActiveNav(nav);
          }
          setDetailEventId(null);
          setSeatSelectState({ eventId: null });
          setCheckoutData(null);
          setBookingConfirmation(null);
        }}
        selectedCity={selectedCity}
        onSelectCity={(city) => {
          releaseCheckoutHold();
          setSelectedCity(city);
          setActiveNav('explore');
          setDetailEventId(null);
          setSeatSelectState({ eventId: null });
          setCheckoutData(null);
          setBookingConfirmation(null);
        }}
        selectedCategory={category}
        onSelectCategory={(cat) => {
          releaseCheckoutHold();
          setCategory(cat);
          setActiveNav('explore');
          setDetailEventId(null);
          setSeatSelectState({ eventId: null });
          setCheckoutData(null);
          setBookingConfirmation(null);
        }}
        searchQuery={search}
        onSearchChange={setSearch}
        ticketCount={myTickets.length}
        showSubNav={
          activeNav === 'explore' &&
          !bookingConfirmation &&
          !checkoutData &&
          !activeSeatEvent &&
          !activeDetailEvent
        }
        onNotifyClick={() =>
          setToast({
            open: true,
            message: 'Mở bán vé Anh Trai Say Hi Concert 2026 — Đêm Chung Kết!',
          })
        }
      />

      <Box component="main" sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {activeNav === 'explore' &&
          !bookingConfirmation &&
          !checkoutData &&
          !activeSeatEvent &&
          !activeDetailEvent && (
            <HomeExploreView
              events={events}
              filteredEvents={filteredEvents}
              isFiltering={isFiltering}
              searchQuery={search}
              onSearchChange={setSearch}
              onResetFilters={() => {
                setCategory('ALL');
                setSelectedCity('ALL');
                setSearch('');
              }}
              onSelectCity={setSelectedCity}
              onSelectCategory={setCategory}
              onOpenDetail={handleOpenDetail}
            />
          )}

        {activeNav === 'resale' && (
          <ResalePage
            resaleEvents={resaleEvents}
            searchQuery={search}
            onBuyResale={(item) => {
              setResaleEvents((prev) =>
                prev.map((ev) =>
                  ev.id === item.id
                    ? { ...ev, available: Math.max(0, ev.available - 1) }
                    : ev
                )
              );
              setMyTickets((prev) => [
                {
                  id: Date.now(),
                  eventTitle: item.title,
                  tierName: item.tierName,
                  quantity: 1,
                  total: item.price,
                  venue: item.venue,
                  statusLabel: 'Vé bán lại · Đã chuyển tên QR',
                },
                ...prev,
              ]);
              setToast({ open: true, message: t.resaleBuySuccess });
            }}
            onAddResaleListing={(newItem) => {
              setResaleEvents((prev) => [newItem, ...prev]);
              setToast({ open: true, message: t.resaleListSuccess });
            }}
          />
        )}

        {activeNav === 'voting' && (
          <VotingPage
            searchQuery={search}
            onNotify={(message) => setToast({ open: true, message })}
          />
        )}

        {activeNav === 'blog' && <BlogPage searchQuery={search} />}

        {activeNav === 'admin' && (
          <AdminDashboardPage
            userRole={authUser?.role}
            onNavigateHome={() => setActiveNav('explore')}
          />
        )}

        {activeNav === 'account' && (
          <AccountPage
            initialTab={accountTab}
            profile={userProfile}
            onSaveProfile={async (updated) => {
              const account = await authApi.updateProfile({
                name: updated.fullName,
                phoneCountryCode: updated.phoneCountryCode,
                phoneNumber: updated.phoneNumber || null,
                dateOfBirth: updated.dob || null,
                gender: updated.gender || null,
                avatarUrl: updated.avatarUrl || null,
              });
              setAuthUser(account);
              const savedProfile = toUserProfile(account);
              setUserProfile(savedProfile);
              setToast({ open: true, message: t.profileUpdated });
              return savedProfile;
            }}
            onLogout={async () => {
              releaseCheckoutHold();
              try {
                await authApi.logout();
              } finally {
                localStorage.removeItem('ticketflow_access_token');
                setAuthUser(null);
                setActiveNav('explore');
                setToast({ open: true, message: 'Đã đăng xuất' });
              }
            }}
            myTickets={myTickets}
            savedEvents={events.filter((e) => savedEventIds.includes(e.id))}
            recommendedEvents={events}
            onNavigateHome={() => setActiveNav('explore')}
            onOpenEvent={(ev) => {
              setActiveNav('explore');
              handleOpenDetail(ev);
            }}
            onPayNow={async (booking) => {
              try {
                const detail = await bookingApi.getBookingTickets(booking.bookingId);
                setCheckoutData({
                  bookingId: booking.bookingId,
                  bookingTotal: booking.totalAmount,
                  bookingExpiresAt: booking.expiresAt,
                  paymentAttempt: { idempotencyKey: booking.bookingReference || 'pay-' + booking.bookingId },
                  items: detail.tickets ? [{
                    tier: {
                      name: detail.tickets[0]?.ticketType || detail.tickets[0]?.tierName || 'Vé',
                      price: booking.totalAmount / (detail.tickets.length || 1),
                    },
                    quantity: detail.tickets.length,
                    ticketIds: detail.tickets.map(t => t.ticketId),
                    seatIds: detail.tickets.map(t => t.seatCode).filter(Boolean)
                  }] : [],
                  event: { title: booking.eventTitle, venue: booking.venueName, dateDisplay: booking.startDate }
                });
                setCheckoutStep('questions');
                setActiveNav('explore');
              } catch {
                setToast({ open: true, severity: 'error', message: 'Không thể mở phiên thanh toán cho đơn này.' });
              }
            }}
            onOpenOrganizerCenter={() => setActiveNav('organizer')}
          />
        )}

        <Container
          maxWidth={isFullBleedContent ? false : 'lg'}
          disableGutters={isFullBleedContent}
          sx={{
            flex:
              activeNav === 'account' ||
              activeNav === 'tickets' ||
              activeNav === 'resale' ||
              activeNav === 'voting' ||
              activeNav === 'blog' ||
              (activeNav === 'explore' &&
                !bookingConfirmation &&
                !checkoutData &&
                !activeSeatEvent &&
                !activeDetailEvent)
                ? 0
                : 1,
            pt:
              isFullBleedContent
                ? 0
                :
              activeNav === 'account' ||
              activeNav === 'tickets' ||
              activeNav === 'resale' ||
              activeNav === 'voting' ||
              activeNav === 'blog' ||
              (activeNav === 'explore' &&
                !bookingConfirmation &&
                !checkoutData &&
                !activeSeatEvent &&
                !activeDetailEvent)
                ? 0
                : 3,
            pb:
              isFullBleedContent
                ? 0
                :
              activeNav === 'account' ||
              activeNav === 'tickets' ||
              activeNav === 'resale' ||
              activeNav === 'voting' ||
              activeNav === 'blog' ||
              (activeNav === 'explore' &&
                !bookingConfirmation &&
                !checkoutData &&
                !activeSeatEvent &&
                !activeDetailEvent)
                ? 0
                : 7,
          }}
        >
        {activeNav === 'explore' && bookingConfirmation && (
          <BookingSuccessPage
            confirmation={bookingConfirmation}
            onGoHome={() => setBookingConfirmation(null)}
            onViewQrTickets={() => {
              setBookingConfirmation(null);
              setActiveNav('tickets');
            }}
          />
        )}

        {activeNav === 'explore' &&
          !bookingConfirmation &&
          checkoutData &&
          checkoutStep === 'questions' && (
          <BookingQuestionsPage
            checkoutData={checkoutData}
            onBack={handleCancelBooking}
            submitting={bookingBusy}
            onContinue={handleContinueToPayment}
          />
        )}

        {activeNav === 'explore' &&
          !bookingConfirmation &&
          checkoutData &&
          checkoutStep === 'payment' && (
          <CheckoutPage
            checkoutData={checkoutData}
            onBack={() => setCheckoutStep('questions')}
            onCompletePayment={handleCompletePayment}
            onNotify={(message) => setToast({ open: true, message })}
          />
        )}

        {activeNav === 'explore' && !bookingConfirmation && !checkoutData && activeSeatEvent && (
          <SeatSelectionPage
            event={ticketSelectionEvent || activeSeatEvent}
            inventory={seatInventory?.localEventId === activeSeatEvent.id
              ? seatInventory.inventory
              : null}
            inventoryLoading={inventoryLoading}
            inventoryError={inventoryError}
            onRetryInventory={() => setInventoryRefreshKey((key) => key + 1)}
            onBack={() => setSeatSelectState({ eventId: null })}
            onConfirmCheckout={handleProceedToCheckout}
          />
        )}

        {activeNav === 'explore' && !bookingConfirmation && !checkoutData && !activeSeatEvent && activeDetailEvent && (
          <EventDetailPage
            event={activeDetailEvent}
            isSaved={savedEventIds.includes(activeDetailEvent.id)}
            onToggleSave={handleToggleSave}
            onShare={handleShareEvent}
            onBack={() => setDetailEventId(null)}
            onBookTier={handleOpenSeatSelection}
            recommendedEvents={events.filter((event) => event.id !== activeDetailEvent.id)}
            onOpenEvent={handleOpenDetail}
          />
        )}

        </Container>
      </Box>

      <Footer
        onNavigateHome={() => {
          releaseCheckoutHold();
          setActiveNav('explore');
          setDetailEventId(null);
          setSeatSelectState({ eventId: null });
          setCheckoutData(null);
          setBookingConfirmation(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <BookingModal
        event={activeBookingEvent}
        initialTierId={bookingState.tierId}
        open={Boolean(activeBookingEvent)}
        onClose={() => setBookingState({ eventId: null, tierId: null })}
        onConfirm={handleConfirmBooking}
      />

      <AuthDialog
        open={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPendingHoldPayload(null);
        }}
        onLogin={async (payload) => handleAuthenticated(await authApi.login(payload))}
        onRegister={async (payload) => handleAuthenticated(await authApi.register(payload))}
      />

      <Snackbar
        open={toast.open}
        autoHideDuration={toast.severity === 'error' ? 6000 : 3000}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={toast.severity || 'success'}
          variant="filled"
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          sx={{ maxWidth: '450px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
