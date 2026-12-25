import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend, Rate } from 'k6/metrics';

const VUS = Number(__ENV.VUS || 1000);
const DURATION = __ENV.DURATION || '30s';
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8090';

const searchSuccess = new Counter('discovery_search_success');
const searchFail = new Counter('discovery_search_fail');
const searchLatency = new Trend('discovery_search_latency_ms');
const featuredSuccess = new Counter('discovery_featured_success');
const featuredFail = new Counter('discovery_featured_fail');
const detailSuccess = new Counter('discovery_detail_success');
const detailFail = new Counter('discovery_detail_fail');
const sessionsSuccess = new Counter('discovery_sessions_success');
const sessionsFail = new Counter('discovery_sessions_fail');
const tiersSuccess = new Counter('discovery_tiers_success');
const tiersFail = new Counter('discovery_tiers_fail');

const errorRate = new Rate('discovery_error_rate');

export const options = {
  scenarios: {
    discovery_read_heavy: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: VUS * 0.2 },   // Warm up
        { duration: '10s', target: VUS * 0.5 },   // Ramp up
        { duration: DURATION, target: VUS },      // Sustained load
        { duration: '10s', target: 0 },           // Cool down
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    discovery_search_latency_ms: ['p(95)<300', 'p(99)<500'],
    discovery_error_rate: ['rate<0.01'],
  },
};

const keywords = ['Anh Trai', 'Say Hi', 'Concert', 'Hà Anh Tuấn', 'VIP'];
const categories = ['Âm nhạc', 'Sân khấu', 'Lễ hội âm nhạc'];
const cities = ['TP. Hồ Chí Minh', 'Hà Nội'];

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function setup() {
  // Verify service is up
  const health = http.get(`${BASE_URL}/actuator/health`);
  if (health.status !== 200) {
    throw new Error(`Service unhealthy: ${health.status}`);
  }
  console.log('Service is healthy, starting load test...');
  
  // Pre-fetch some valid event IDs from search to use in detail endpoints
  const searchRes = http.get(`${BASE_URL}/api/v1/events?size=50`);
  let eventIds = [300001, 300002, 300003, 300004, 300005]; // fallback
  
  if (searchRes.status === 200) {
    const body = searchRes.json();
    if (body && body.content && body.content.length > 0) {
      eventIds = body.content.map(e => e.id).slice(0, 20);
    }
  }
  
  return { eventIds };
}

export default function (data) {
  const eventIds = data.eventIds || [300001];
  const randomEventId = randomElement(eventIds);
  const headers = { 'Content-Type': 'application/json' };

  // 1. Search with random filters (heaviest endpoint)
  if (Math.random() < 0.4) {
    const params = new URLSearchParams();
    if (Math.random() < 0.5) params.set('keyword', randomElement(keywords));
    if (Math.random() < 0.3) params.set('category', randomElement(categories));
    if (Math.random() < 0.3) params.set('city', randomElement(cities));
    params.set('page', '0');
    params.set('size', '12');
    params.set('sort', randomElement(['date', 'title', 'hot']));

    const start = new Date();
    const res = http.get(`${BASE_URL}/api/v1/events?${params.toString()}`, { headers, tags: { name: 'SearchEvents' } });
    searchLatency.add(new Date() - start);

    const ok = check(res, {
      'search status 200': (r) => r.status === 200,
      'search returns page': (r) => r.json('content') !== undefined,
      'search response time < 500ms': (r) => r.timings.duration < 500,
    });
    errorRate.add(!ok);
    ok ? searchSuccess.add(1) : searchFail.add(1);
  }

  // 2. Featured events (lightweight, high cache hit potential)
  if (Math.random() < 0.2) {
    const res = http.get(`${BASE_URL}/api/v1/events/featured?limit=4`, { headers, tags: { name: 'FeaturedEvents' } });
    const ok = check(res, {
      'featured status 200': (r) => r.status === 200,
      'featured returns array': (r) => Array.isArray(r.json()),
    });
    errorRate.add(!ok);
    ok ? featuredSuccess.add(1) : featuredFail.add(1);
  }

  // 3. Event Detail (critical for cache verification)
  if (Math.random() < 0.25) {
    const res = http.get(`${BASE_URL}/api/v1/events/${randomEventId}`, { headers, tags: { name: 'EventDetail' } });
    const ok = check(res, {
      'detail status 200': (r) => r.status === 200,
      'detail has title': (r) => r.json('title') !== undefined,
      'detail has lineup': (r) => Array.isArray(r.json('lineup')),
    });
    errorRate.add(!ok);
    ok ? detailSuccess.add(1) : detailFail.add(1);
  }

  // 4. Sessions
  if (Math.random() < 0.1) {
    const res = http.get(`${BASE_URL}/api/v1/events/${randomEventId}/sessions`, { headers, tags: { name: 'EventSessions' } });
    const ok = check(res, {
      'sessions status 200': (r) => r.status === 200,
      'sessions returns array': (r) => Array.isArray(r.json()),
    });
    errorRate.add(!ok);
    ok ? sessionsSuccess.add(1) : sessionsFail.add(1);
  }

  // 5. Ticket Tiers (important for pricing display)
  if (Math.random() < 0.05) {
    const res = http.get(`${BASE_URL}/api/v1/events/${randomEventId}/ticket-tiers`, { headers, tags: { name: 'TicketTiers' } });
    const ok = check(res, {
      'tiers status 200': (r) => r.status === 200,
      'tiers has eventId': (r) => r.json('eventId') !== undefined,
      'tiers has tier array': (r) => Array.isArray(r.json('tiers')),
    });
    errorRate.add(!ok);
    ok ? tiersSuccess.add(1) : tiersFail.add(1);
  }

  sleep(0.05); // Small think time to simulate real user behavior
}

export function handleSummary(data) {
  return {
    'stdout': textSummary(data, { indent: ' ', enableColors: true }),
    'discovery-load-test-summary.json': JSON.stringify(data, null, 2),
  };
}