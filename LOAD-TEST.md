# Load Testing Guide (`vigneshnalla.com`)

Goal: Verify the production static assets and Express server sustain **200 concurrent visitors** on static routes with **0% error rate** and responsive tail latency, while confirming API rate limits (`429`) protect dynamic routes gracefully.

---

## 1. Start the Production Server Locally

```bash
npm start
```

This runs `npm run build` and starts `NODE_ENV=production tsx server.ts` on `http://localhost:3000`.

---

## 2. Option A — Quick Load Test with `autocannon`

Run 200 concurrent connections against the landing page and static assets for 20 seconds:

```bash
npx autocannon -c 200 -d 20 http://localhost:3000/
```

Test the cached GitHub activity route (`/api/github`) and health check (`/api/health`):

```bash
npx autocannon -c 50 -d 15 http://localhost:3000/api/health
```

**Target thresholds:**
- Static `/` & `/assets/*`: `0` non-2xx/3xx responses, `0` socket errors/timeouts, p99 latency `< 150 ms` locally.
- `/api/health`: `0` 5xx errors.

---

## 3. Option B — Multi-Step Scenario with `k6`

Save as `load-test.js` and run `k6 run load-test.js`:

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 50 },
    { duration: '20s', target: 200 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
  },
};

export default function () {
  const page = http.get('http://localhost:3000/');
  check(page, {
    'landing status 200': (r) => r.status === 200,
  });

  const portrait = http.get('http://localhost:3000/assets/vignesh-portrait-800.webp');
  check(portrait, {
    'portrait cached 200': (r) => r.status === 200,
  });

  const health = http.get('http://localhost:3000/api/health');
  check(health, {
    'health status 200 or 429': (r) => r.status === 200 || r.status === 429,
  });

  sleep(1);
}
```
