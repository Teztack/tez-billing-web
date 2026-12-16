# Local infrastructure

`tez dev up` starts the services in `docker-compose.dev.yml`; ports come from `.env` (unique per repo).

| Service                         | URL                                                         | Profile          |
| ------------------------------- | ----------------------------------------------------------- | ---------------- |
| Postgres                        | `postgres://postgres:postgres@localhost:5478/tezretail_web` | core             |
| Redis                           | `redis://localhost:6425`                                    | core             |
| Mailpit (sent mail)             | http://localhost:8071                                       | core             |
| S3 (SeaweedFS)                  | http://localhost:8379                                       | `--profile s3`   |
| Grafana (logs, traces, metrics) | http://localhost:3346                                       | `--profile obs`  |
| OTLP endpoint                   | http://localhost:4364                                       | `--profile obs`  |
| Lighthouse CI server            | http://localhost:9001                                       | `--profile perf` |

## Follow one request end to end

1. `tez dev up --profile obs`, set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4364` in `.env`, `bun run dev`.
2. Make a request and copy its `X-Request-Id` response header (and `traceparent`).
3. Grafana → Dashboards → "Tezretail Web — service": paste the id into **Request id** → the request's log lines.
4. Click the `trace_id` on a log line → the trace in Tempo; the RED panels show it in the request rate and latency.
