# Load test (k6)

Target from the checklist: p95 under 200ms at 10.000 concurrent users.

## Status

The `smoke` scenario (10 VUs, 30s) ran locally on 2026-12-31 against the API on port 3187 with
temporary PostgreSQL 17, Redis, and S3Mock on the same laptop (Ryzen 7 5800H, 8 cores / 16 logical,
13.9 GB RAM) and `TRUST_PROXY=127.0.0.1`. With the real Redis container (PROD-005) result:
750/750 checks passed, `http_req_duration` p95 52.54ms, `http_req_failed` 0.00%,
`business_failures` 0.00%. The earlier PROD-004 run (p95 19.45ms) accidentally used
`ioredis-mock`; the real Redis run is the current reference. That is a local sanity result, not the
capacity SLA.

The `load` scenario (ramping to 10.000 VUs) has **not** been executed; it needs a staging host
with Postgres and Redis and enough client capacity. A laptop running the API and k6 on the same
machine measures itself, not the API.

Each VU sends `X-Forwarded-For: 10.<vu>.<vu>.1` so the API rate limiter (100 requests/minute per
IP) sees distinct clients, and sleeps 2 seconds between 3-request iterations. The API only honors
that header when the connection comes from a proxy listed in `TRUST_PROXY`: for a local run start
the API with `TRUST_PROXY=127.0.0.1`; for staging set `TRUST_PROXY` to the load balancer/proxy
address and make the proxy overwrite or normalize `X-Forwarded-For` from untrusted clients. Without
`TRUST_PROXY`, all VUs share one rate-limit bucket and the run fails with 429.

## Run it

```bash
# smoke: 10 VUs for 30s, safe on staging
k6 run loadtest/k6-smoke.js

# SLA run: ramps to 10.000 VUs for 5 minutes at peak
BASE_URL=https://staging.example.com k6 run -e SCENARIO=load loadtest/k6-smoke.js
```

## What must be recorded for the row to close

1. The command line used, including `BASE_URL` and `SCENARIO`.
2. The k6 summary block showing `http_req_duration p(95)` and `p(99)`.
3. The API host spec (vCPU, RAM) and the k6 host spec, because a client bottleneck reads
   as an API bottleneck in the summary.
4. Database and Redis connection counts during the peak, so pool exhaustion is visible.

## Thresholds in the script

| Metric | Threshold |
| --- | --- |
| `http_req_duration` | p95 < 200ms, p99 < 500ms |
| `http_req_failed` | rate < 1% |
| `business_failures` | rate < 1% |
| `product_list_duration` | p95 < 200ms |

`business_failures` counts a 200 response with `success: false`, which the HTTP-level failure
rate would otherwise miss.

## Known caveat

`GET /api/v1/products` applies cursor pagination, so each request reads at most `limit + 1`
rows. Without an index on `(created_at, id)` the query still sorts the whole published set,
and the p95 target will not hold at 10.000 VUs. Verify the plan before trusting a pass.
