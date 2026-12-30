# Rith Computer Shop · Admin Frontend

A web admin app for the **Rith Computer Shop** Spring Boot API. It is built with
**React + TypeScript + Vite** and talks to the Spring Boot REST API.

The UI covers the catalog that the API currently exposes:

| Page | Endpoints used |
| --- | --- |
| Dashboard | `GET /products`, `GET /brands`, `GET /colors`, `GET /product-imports` |
| Products | `GET/POST/PUT/DELETE /products` |
| Product images | `POST /images` (multipart), `GET /images/{id}` |
| Brands | `GET/POST/PUT/DELETE /brands`, `GET /brands/{id}/models` |
| Models | `GET /models`, `GET /brands/{id}/models`, `POST /models` |
| Colors | `GET/POST/PUT/DELETE /colors` |
| Stock imports | `GET/POST/PUT/DELETE /product-imports` |

## Quick start

Requirements: **Node.js 20+** and the Spring Boot backend running on
`http://localhost:8080`.

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

By default Vite proxies every `/api/*` request to `VITE_PROXY_TARGET` and strips
the `/api` prefix (see `vite.config.ts`). That means `/api/auth/login` in the
browser becomes `/auth/login` on the Spring server — the Spring controllers are
mounted at the root, **not** under `/api`. The deployed API also supports CORS,
so `http.ts` automatically falls back to calling
`https://api.rith-dev-404.website` directly if a proxy is unreachable or forwards
`/api` without stripping it.

### Environment variables

Copy `.env.example` to `.env` if you need to change the defaults:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Prefix used for API calls (`/api` for proxy, or `https://api.rith-dev-404.website` for direct). Avoid `/api` suffix on full URLs. |
| `VITE_PROXY_TARGET` | `https://api.rith-dev-404.website` | Dev-server proxy target. Use `http://localhost:8080` for a local Spring Boot server. |
| `VITE_API_FALLBACK_URL` | `https://api.rith-dev-404.website` | Direct API origin tried if the `/api` proxy fails. |
| `VITE_ASSET_BASE_URL` | *(empty)* | Optional prefix for product images served by the backend. |

### Production build

```bash
npm run build
npm run preview
```

The static output lives in `dist/`. When the frontend is deployed on a different
origin than the API, set `VITE_API_BASE_URL` to the full API URL and enable CORS
on the Spring Boot application.

## Project structure

The app is split by **layer first, feature second** so each concern stays easy to
find:

```text
src/
├── api/                 # One module per backend resource (fetch calls only)
│   ├── brands.ts
│   ├── colors.ts
│   ├── products.ts
│   ├── models.ts
│   └── imports.ts
├── components/
│   ├── Icons.tsx        # Inline SVG icon set (no icon dependency)
│   ├── PageHeader.tsx
│   ├── ProductThumb.tsx
│   └── ui/              # Reusable presentation primitives
│       ├── Button.tsx
│       ├── Form.tsx     # Field, Input, Select, Textarea, FormGrid
│       ├── Modal.tsx
│       ├── ConfirmDialog.tsx
│       ├── Pagination.tsx
│       ├── Feedback.tsx # Badge, Alert, EmptyState
│       ├── TableStatus.tsx
│       ├── Spinner.tsx
│       └── Toast.tsx
├── features/            # One folder per page + its form modal
│   ├── dashboard/
│   ├── products/
│   ├── brands/
│   ├── models/
│   ├── colors/
│   └── imports/
├── hooks/
│   ├── usePagedList.ts  # PageDTO loading + pagination state
│   └── useDebouncedValue.ts
├── layout/              # App shell, sidebar, top bar, navigation config
├── lib/                 # http client, formatting, asset URLs, helpers
├── styles/              # tokens / global / components / pages CSS
├── types/               # TypeScript mirrors of DTOs and entities
├── App.tsx
└── main.tsx
```

### Data flow

```text
Page (features/*)
  → api module (src/api/*)
    → http() wrapper (src/lib/http.ts)
      → /api proxy → Spring Boot controller
```

`usePagedList` understands the backend's `PageDTO` envelope
(`{ list, pagination }`) and sends the 1-based `_page` and `_limit` query
parameters used by `PageUtil`.

## API notes and current limitations

These are deliberate choices that match the backend as it exists today:

- **Brands** support server-side filtering by `name` (debounced search) and
  pagination.
- **Products, colors and stock imports** only expose pagination — there is no
  server-side text search or sorting, so the UI does not fake one.
- **Product images** can be uploaded from the product form (`POST /images`,
  multipart field `file`, max 5 MB). The API stores them in PostgreSQL and serves
  them from `/images/{id}`. `VITE_ASSET_BASE_URL` can stay empty because `/images`
  is proxied/rewritten alongside `/api`.
- **Models** can be listed (all models via `GET /models`, or per brand via
  `GET /brands/{id}/models`) and created. There is still no update/delete endpoint.
  `ModelDTO` now includes `id`, `brandId`, `brandName` and `name`.
- The product form loads the full model list from `GET /models`, so a newly created
  model is immediately selectable. The manual numeric model ID input remains as a
  fallback only.
- **Sales** entities exist in the backend but no sales controller is exposed yet,
  so no sales screens are included.
- Deleting a brand/color/product that is still referenced can be rejected by the
  database. The UI surfaces the backend error message in a toast.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with API proxy. |
| `npm run build` | Type-check and build for production. |
| `npm run preview` | Preview the production build. |
| `npm run typecheck` | Run TypeScript only. |
