import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const VUS = 500;
const DURATION = '10s';
const BASE_URL = 'http://localhost:8090';
const EVENT_ID = 1;

const holdSuccess = new Counter('hold_success');
const holdConflict = new Counter('hold_conflict');
const holdError = new Counter('hold_error');
const holdLatency = new Trend('hold_latency_ms');

export const options = {
  scenarios: {
    multi_seat_write: {
      executor: 'per-vu-iterations',
      vus: VUS,
      iterations: 1, // Each VU attempts 1 hold
      maxDuration: DURATION,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'], // < 1% errors
    hold_latency_ms: ['p(95)<2000'],
  },
};

export function setup() {
  // 1. Get 1000 available ticket IDs for event 1
  const invRes = http.get(`${BASE_URL}/api/v1/events/${EVENT_ID}/inventory`);
  const body = invRes.json();
  let ticketIds = [];
  if (body && body.tiers) {
    for (const tier of body.tiers) {
      if (tier.name === 'GA STANDING') {
        ticketIds = tier.tickets
          .filter(t => t.status === 'AVAILABLE')
          .map(t => t.ticketId);
      }
    }
  }

  if (ticketIds.length < 500) {
    throw new Error(`Not enough available tickets for test: found ${ticketIds.length}, need 500+`);
  }

  // 2. Prepare 500 test users - we'll use existing users to speed up setup
  // Since we already have 1951 users in DB, we can just login
  const tokens = [];
  for (let i = 1; i <= VUS; i++) {
    // Users seeded in schema.sql or previously registered
    // For this test, let's register fresh ones to be safe
    const email = `write_test_${Date.now()}_${i}@ticketflow.vn`;
    const authRes = http.post(
      `${BASE_URL}/api/v1/auth/register`,
      JSON.stringify({
        name: `Write Test User ${i}`,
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

  if (tokens.length < VUS) {
    throw new Error(`Failed to register enough users: got ${tokens.length}/${VUS}`);
  }

  return { tokens, ticketIds };
}

export default function (data) {
  const token = data.tokens[__VU - 1];
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // Pick a random ticket from the pool
  const ticketId = data.ticketIds[Math.floor(Math.random() * data.ticketIds.length)];

  const holdRes = http.post(
    `${BASE_URL}/api/v1/bookings/hold`,
    JSON.stringify({ eventId: EVENT_ID, ticketIds: [ticketId] }),
    { 
      headers: authHeaders,
      tags: { name: 'HoldTicket' }
    }
  );

  holdLatency.add(holdRes.timings.duration);

  const isOk = check(holdRes, {
    'is status 201 or 409': (r) => r.status === 201 || r.status === 409,
  });

  if (holdRes.status === 201) {
    holdSuccess.add(1);
  } else if (holdRes.status === 409) {
    holdConflict.add(1);
  } else {
    holdError.add(1);
    console.error(`Unexpected status: ${holdRes.status} for ticket ${ticketId}`);
  }
}

export function teardown(data) {
  // Post-test check could be done here or manually
}
