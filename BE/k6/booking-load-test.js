import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const VUS = Number(__ENV.VUS || 1000);
const DURATION = __ENV.DURATION || '10s';
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8090';
const EVENT_ID = Number(__ENV.EVENT_ID || 1);

const holdSuccess = new Counter('hold_success');
const holdConflict = new Counter('hold_conflict');
const holdError = new Counter('hold_error');
const holdLatency = new Trend('hold_latency_ms');

export const options = {
  scenarios: {
    race_condition_spike: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '3s', target: VUS },
        { duration: DURATION, target: VUS },
        { duration: '3s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    hold_latency_ms: ['p(95)<1500'],
  },
};

export function setup() {
  // 1. Fetch inventory to find a target ticket ID for race condition testing
  const invRes = http.get(`${BASE_URL}/api/v1/events/${EVENT_ID}/inventory`);
  const body = invRes.json();
  let targetTicketId = 1;
  if (body && body.tiers) {
    for (const tier of body.tiers) {
      for (const ticket of tier.tickets || []) {
        if (ticket.status === 'AVAILABLE') {
          targetTicketId = ticket.ticketId;
          break;
        }
      }
      if (targetTicketId !== 1) break;
    }
  }

  // 2. Pre-register a pool of test users (e.g. 200 users) in setup() to avoid BCrypt hashing skew during load test
  const poolSize = 200;
  const tokens = [];
  const batchId = Date.now();

  for (let i = 0; i < poolSize; i++) {
    const email = `k6_race_${batchId}_${i}@ticketflow.vn`;
    const authRes = http.post(
      `${BASE_URL}/api/v1/auth/register`,
      JSON.stringify({
        name: `K6 Race User ${i}`,
        email: email,
        password: 'Password123!',
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );

    if (authRes.status === 200 || authRes.status === 201) {
      const token = authRes.json('accessToken');
      if (token) {
        tokens.push(token);
      }
    }
  }

  if (tokens.length === 0) {
    throw new Error('Failed to pre-register any users in setup()');
  }

  return { tokens, targetTicketId };
}

export default function (data) {
  if (!data.tokens || data.tokens.length === 0) {
    return;
  }

  // Each VU picks a token from the pre-registered pool
  const token = data.tokens[(__VU - 1) % data.tokens.length];
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const ticketIdToHold = data.targetTicketId || 1;

  const holdRes = http.post(
    `${BASE_URL}/api/v1/bookings/hold`,
    JSON.stringify({ eventId: EVENT_ID, ticketIds: [ticketIdToHold] }),
    { 
      headers: authHeaders,
      tags: { name: 'HoldTicket' },
      expectedStatuses: [200, 201, 409, 400]
    }
  );

  holdLatency.add(holdRes.timings.duration);

  if (holdRes.status === 201 || holdRes.status === 200) {
    holdSuccess.add(1);
    const bookingId = holdRes.json('bookingId');
    if (bookingId) {
      const checkoutRes = http.post(
        `${BASE_URL}/api/v1/bookings/${bookingId}/checkout`,
        null,
        { headers: authHeaders }
      );
      if (checkoutRes.status === 200) {
        const idemKey = checkoutRes.json('idempotencyKey');
        http.post(
          `${BASE_URL}/api/v1/payments/mock/complete`,
          JSON.stringify({ bookingId, idempotencyKey: idemKey }),
          { headers: authHeaders }
        );
      }
    }
  } else if (holdRes.status === 409 || holdRes.status === 400) {
    holdConflict.add(1);
  } else {
    holdError.add(1);
  }

  sleep(0.1);
}

