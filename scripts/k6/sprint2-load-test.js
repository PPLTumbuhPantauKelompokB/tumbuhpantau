import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    sprint2_operational_load: {
      executor: 'ramping-vus',
      startVUs: 5,
      stages: [
        { duration: '10s', target: 20 },
        { duration: '25s', target: 20 },
        { duration: '5s', target: 0 }
      ],
      gracefulRampDown: '5s'
    }
  },
  thresholds: {
    http_req_failed: ['rate==0'],
    http_req_duration: ['p(95)<=2000'],
    'http_req_duration{scenario_step:measurement_preview}': ['p(95)<=2000'],
    'http_req_duration{scenario_step:dashboard_stats}': ['p(95)<=2000'],
    'http_req_duration{scenario_step:csv_export}': ['p(95)<=2000']
  }
};

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3001';
const SESSION_POOL_SIZE = Number(__ENV.SESSION_POOL_SIZE || 5);

export function setup() {
  const sessions = [];
  const username = __ENV.LOAD_USERNAME || 'petugas.melati';
  const password = __ENV.LOAD_PASSWORD || '123456';

  for (let i = 0; i < SESSION_POOL_SIZE; i += 1) {
    const jar = new http.CookieJar();
    const loginRes = http.post(
      `${BASE_URL}/api/v1/auth/login`,
      JSON.stringify({ username, password }),
      {
        headers: { 'Content-Type': 'application/json' },
        jar,
        tags: { scenario_step: 'auth_setup' }
      }
    );

    const ok = check(loginRes, {
      'setup login status 200': (r) => r.status === 200
    });

    const sidCookie = loginRes.cookies?.['tumbuhpantau.sid']?.[0]?.value || '';
    const body = ok ? loginRes.json() : null;
    const csrfToken = body?.data?.csrfToken || '';

    if (!ok || !sidCookie || !csrfToken) {
      throw new Error(
        `Setup login #${i + 1} gagal (status=${loginRes.status}, body=${loginRes.body})`
      );
    }

    sessions.push({ sidCookie, csrfToken });
  }

  return { sessions };
}

export default function (authData) {
  const session = authData.sessions[(__VU - 1) % authData.sessions.length];
  const cookieHeader = `tumbuhpantau.sid=${session.sidCookie}`;

  const previewRes = http.post(
    `${BASE_URL}/api/v1/measurements/preview`,
    JSON.stringify({
      birth_date: '2025-05-10',
      measured_at: '2026-11-11',
      sex: 'L',
      weight_kg: 9.4,
      length_height_cm: 75.5,
      position: 'recumbent'
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
        'X-CSRF-Token': session.csrfToken
      },
      tags: { scenario_step: 'measurement_preview' }
    }
  );

  check(previewRes, {
    'preview Z-Score status 200': (r) => r.status === 200,
    'preview mengembalikan zScore valid': (r) => typeof r.json()?.data?.zScore === 'number'
  });

  const dashboardRes = http.get(`${BASE_URL}/api/v1/dashboard/stats?period=2026-11`, {
    headers: { Cookie: cookieHeader },
    tags: { scenario_step: 'dashboard_stats' }
  });

  check(dashboardRes, {
    'dashboard stats status 200': (r) => r.status === 200,
    'dashboard mengembalikan KPI': (r) => r.json()?.success === true
  });

  const csvRes = http.get(`${BASE_URL}/api/v1/reports/export-csv?period=2026-11`, {
    headers: { Cookie: cookieHeader },
    tags: { scenario_step: 'csv_export' }
  });

  check(csvRes, {
    'ekspor CSV status 200': (r) => r.status === 200,
    'ekspor CSV memiliki header valid tanpa NIK': (r) =>
      r.body &&
      r.body.includes('periode,kode_organisasi,nama_organisasi') &&
      !r.body.toLowerCase().includes('nik')
  });

  sleep(0.5);
}
