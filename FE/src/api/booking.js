import { request } from './auth';

const normalizeTitle = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const bookingApi = {
  async findEventByTitle(title) {
    const result = await request(
      `/api/v1/events?keyword=${encodeURIComponent(title)}&size=100`
    );
    const expected = normalizeTitle(title);
    const events = result?.content || [];
    const match =
      events.find((event) => normalizeTitle(event.title) === expected) ||
      events.find((event) => {
        const candidate = normalizeTitle(event.title);
        return candidate.includes(expected) || expected.includes(candidate);
      });
    if (!match) {
      throw new Error('Sự kiện này chưa được đồng bộ với kho vé backend.');
    }
    return match;
  },

  // Discovery APIs
  list: (params = {}) => {
    const search = new URLSearchParams();
    if (params.keyword) search.append('keyword', params.keyword);
    if (params.category) search.append('category', params.category);
    if (params.city) search.append('city', params.city);
    if (params.status) search.append('status', params.status);
    if (params.sort) search.append('sort', params.sort);
    search.append('page', String(params.page ?? 0));
    search.append('size', String(params.size ?? 12));
    return request(`/api/v1/events?${search.toString()}`);
  },

  featured: (limit = 4) => request(`/api/v1/events/featured?limit=${limit}`),

  hot: (limit = 4) => request(`/api/v1/events/hot?limit=${limit}`),

  getById: (eventId) => request(`/api/v1/events/${eventId}`),

  getSessions: (eventId) => request(`/api/v1/events/${eventId}/sessions`),

  getTicketTiers: (eventId) => request(`/api/v1/events/${eventId}/ticket-tiers`),

  inventory: (eventId) => request(`/api/v1/events/${eventId}/inventory`),
  
  hold: (payload) => request('/api/v1/bookings/hold', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  holdByTier: (payload) => request('/api/v1/bookings/hold-tier', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  enterWaitingRoom: (payload) => request('/api/v1/waiting-room/enter', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  validatePromo: (payload) => request('/api/v1/bookings/validate-promo', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  getRotatingQr: (bookingId, pin = '') =>
    request(`/api/v1/bookings/${bookingId}/qr${pin ? `?pin=${encodeURIComponent(pin)}` : ''}`),
  checkout: (bookingId) => request(`/api/v1/bookings/${bookingId}/checkout`, {
    method: 'POST',
  }),
  cancel: (bookingId) => request(`/api/v1/bookings/${bookingId}/cancel`, {
    method: 'POST',
  }),
  get: (bookingId) => request(`/api/v1/bookings/${bookingId}`),
  getByReference: (bookingReference) =>
    request(`/api/v1/bookings/reference/${encodeURIComponent(bookingReference)}`),
  completeMockPayment: (bookingId, idempotencyKey) =>
    request('/api/v1/payments/mock/complete', {
      method: 'POST',
      body: JSON.stringify({ bookingId, idempotencyKey: idempotencyKey }),
    }),
  createStripeIntent: (bookingId, currency = 'usd') =>
    request('/api/v1/payments/stripe/create-intent', {
      method: 'POST',
      body: JSON.stringify({ bookingId, currency }),
    }),
  verifyStripeSession: (bookingId, sessionId) =>
    request('/api/v1/payments/stripe/verify-session', {
      method: 'POST',
      body: JSON.stringify({ bookingId, sessionId }),
    }),

  // My Tickets APIs
  getMyBookings: (status) => {
    const search = new URLSearchParams();
    if (status && status !== 'ALL') search.append('status', status);
    return request(`/api/v1/my-bookings?${search.toString()}`);
  },
  getBookingTickets: (bookingId) =>
    request(`/api/v1/my-bookings/${bookingId}/tickets`),

  // Admin / Organizer Portal APIs
  createEvent: (payload) =>
    request('/api/v1/admin/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  batchGenerateTickets: (eventId, payload) =>
    request(`/api/v1/admin/events/${eventId}/tickets/batch-generate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAnalytics: (eventId) =>
    request(`/api/v1/admin/events/${eventId}/analytics`),
};
