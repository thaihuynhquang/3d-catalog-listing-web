# Oak & Atlas — Furniture Catalog (Frontend)

A React + Vite + TanStack Query frontend for the Phiro mock backend:

1. **Catalog** (`/`) — the full 10,000-product catalog with infinite scrolling, name search and lazy-loaded images.
2. **Product detail** (`/products/:productId`) — a 360° viewer (all 36 angles, drag / slider / keyboard, pinch & Ctrl+scroll zoom, pan) and a button that starts a long-running export job.
3. **Jobs** (`/jobs`) — every job with its state (Queued, In progress, Completed, Cancelled, Failed), a progress bar, and a cancel control.

The app works on desktop, tablet and phone.

---

## Requirements

- Node.js **22+** and npm **10+**
- Docker Desktop with Docker Compose (for the backend, and optionally for the frontend)

## 1. Start the backend

The backend is my fork, [thaihuynhquang/phiro-mock-backend](https://github.com/thaihuynhquang/phiro-mock-backend).
[PR #1](https://github.com/thaihuynhquang/phiro-mock-backend/pull/1) adds a `GET /api/jobs` endpoint. The
frontend uses it when it exists; with a backend that does not have it (for example the original repository),
the jobs page reads each job it started with `GET /api/jobs/{job_id}` instead. Clone both repositories side by side:

```bash
git clone https://github.com/thaihuynhquang/phiro-mock-backend.git
git clone https://github.com/thaihuynhquang/3d-catalog-listing-web.git frontend
```

```
3d-catalog-listing-web/
├── phiro-mock-backend/   # API (FastAPI, Docker)
└── frontend/             # this project
```

1. Download the image library ZIP from the Google Drive folder named in the task.
2. Extract it so that `phiro-mock-backend/assets/manifest.json` exists.
3. Start the API:

   ```bash
   cd phiro-mock-backend
   docker compose up --build -d
   curl http://localhost:8000/health   # {"status":"ok","assets_loaded":10000}
   ```

4. Stop it later with `docker compose down`.

> **Backend change made for this frontend:** `GET /api/jobs` was added to the fork. It lists every job the
> service keeps, newest first, with the optional `label` sent to `POST /api/jobs`. The existing endpoints and
> their response shapes did not change. Backend tests: `cd phiro-mock-backend && uv run --group dev pytest`.

## 2. Run the frontend (development)

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

The Vite dev server proxies `/api` and `/img` to `http://localhost:8000`, so the browser makes same-origin requests.
If the API runs on another port, copy `.env.example` to `.env.local` and set it:

```bash
API_PROXY_TARGET=http://localhost:8001
```

Stop the dev server with `Ctrl+C`.

## 3. Run the tests

```bash
cd frontend
npm test               # Vitest + Testing Library + MSW, runs once
npm run test:watch     # watch mode
npm run typecheck      # TypeScript
npm run lint           # oxlint
```

The tests do not need the backend: MSW mocks the API.

| Area | File |
| --- | --- |
| API client, error format, 429 / `Retry-After` retry policy | `src/lib/api.test.ts` |
| Grid layout maths (≥ 10 products on desktop) | `src/features/catalog/gridLayout.test.ts` |
| Catalog: first page, lazy/priority images, cursor paging, debounced search, empty & error states | `src/features/catalog/CatalogPage.test.tsx` |
| 360° maths: progressive load order, nearest loaded frame, drag, zoom/pan limits | `src/features/product/frameMath.test.ts` |
| Product page: details, every angle via slider, 404, job button disabled until acknowledged, errors | `src/features/product/ProductPage.test.tsx` |
| Job archive: merge rules, persistence, expiry | `src/features/jobs/jobArchive.test.ts` |
| Jobs page: states, progress, polling, cancel acknowledgement, 409, jobs kept after purge, nav badge | `src/features/jobs/JobsPage.test.tsx` |

## 4. Production build

```bash
npm run build          # type-checks, then writes dist/
npm run preview        # serves dist/ on http://localhost:4173 with the same API proxy
```

## 5. Run the frontend in Docker (bonus)

The image builds the app and serves it with nginx. nginx also proxies `/api` and `/img` to the backend.

```bash
cd frontend
docker compose up --build -d        # http://localhost:8080
docker compose down                 # stop
```

Options: `WEB_PORT=3000` changes the port. `BACKEND_URL=http://host.docker.internal:8001` points to another API.

---

## How it works

### Catalog performance (10,000 products)

- **Cursor paging with `useInfiniteQuery`.** 100 products per request (`next_cursor` sent back unchanged).
  A new search starts again without a cursor. The next page loads when the user is 4 rows from the end.
- **Window virtualization (`@tanstack/react-virtual`).** Only the visible rows plus 3 rows of overscan are in
  the DOM (about 60 cards on desktop), even after scrolling through all 10,000 products. Rows have a fixed,
  computed height, so there is no measuring and no layout shift (CLS 0 in Chrome).
- **Images.** `loading="lazy"` and `decoding="async"` below the first row; the first two images get
  `fetchpriority="high"` for LCP. `width`/`height` and `aspect-ratio` reserve the space.
- **Search.** The input is debounced (300 ms), stored in the URL (`?q=`), and the previous results stay on screen
  (`placeholderData: keepPreviousData`) until the new ones arrive. Out-of-date requests are aborted.
- **Back navigation** restores the exact scroll position; the pages come from the TanStack Query cache.
- **Rate limit.** The backend allows 120 requests per minute. `429` responses are retried after `Retry-After`.
- **Code splitting.** The product and jobs pages are lazy routes.

### 360° viewer

- The 36 frames are 1920×1920 PNGs (about 1 MB each). They load 4 at a time in a coarse-to-fine order
  (0°, 180°, 90°, 270°, …), so a rough full rotation works almost immediately and fills in as more frames arrive.
  Until a frame is ready, the nearest loaded angle is shown.
- Frames are decoded off the main thread with `createImageBitmap`, scaled to the display size, and drawn on a
  `<canvas>`. This keeps rotation smooth and memory bounded. When zoomed, the full-resolution frame is shown on top.
- Controls: drag (mouse, pen or touch), the slider (arrow keys; every angle 0°–350°), auto-rotate,
  zoom buttons, pinch, Ctrl/⌘ + scroll, double-click, and drag to pan when zoomed. Vertical page scrolling on
  touch screens still works (`touch-action: pan-y`).

### Jobs

- **Start:** the button is disabled and shows "Sending request…" until the backend answers `202`. Then a
  status message shows "Request accepted. Job … is queued." with a link to the jobs page.
- **Status:** `GET /api/jobs` (or, without it, `GET /api/jobs/{job_id}` for each active job) is polled every 1.5 s on the jobs page (every 5 s elsewhere, for the header badge),
  and only while a job is queued or running.
- **Cancel:** the button is disabled during the request; "Sending cancellation request…" and then
  "Cancellation received. The job stopped at N%." are shown. A `409` (the job already finished) is explained.
- **Jobs never disappear.** The backend deletes finished jobs after 10 minutes. The frontend keeps the last known
  state of every job in `localStorage` and marks purged jobs "Removed from the server after completion".
  Because of this, a purged job stays visible only in the browser that saw it.

### Accessibility

Semantic landmarks and a skip link, `<search>` with a labelled `type="search"` input, native `<progress>` and
`<input type="range">`, `role="status"` messages for job acknowledgements, visible focus styles, 44 px touch
targets, and `prefers-reduced-motion` support.

## Project structure

```
src/
├── components/          Layout, error pages, status badge
├── features/
│   ├── catalog/         infinite grid, search, layout maths
│   ├── product/         product page, 360° viewer, job button
│   └── jobs/            jobs page, polling, localStorage archive
├── lib/                 API client, query client, types, hooks
├── styles/global.css    design tokens and shared styles
└── test/                MSW server, fixtures, render helpers
```

## Known limitations

- The API has no endpoint for one product. The product page shows the name, collection and status from the
  catalog cache. On a direct link (without the catalog loaded) it shows the product ID instead.
- The backend test `tests/test_data.py::test_real_library` expected 200×200 images, but the delivered library
  has 500×500 images. The fork now checks the asset sizes against `manifest.json` instead of a fixed size.
- Pinch zoom, touch pan, swipe-to-rotate and vertical page scrolling were checked in Chrome with simulated
  multi-touch (DevTools protocol), not on a physical touch device.

## Use of AI and reused code

- This project was built with the help of an AI coding assistant (Claude Code, by Anthropic). It wrote code,
  tests and documentation under my direction; I reviewed and verified the result.
- No code was reused from other projects. The project started from the official `npm create vite` React +
  TypeScript template.
