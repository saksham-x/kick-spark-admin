# KickSpark Admin Dashboard

Content management dashboard for the KickSpark Technologies website. React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (Radix), TanStack Query, React Hook Form + Zod and the TipTap rich text editor.

It is a static single-page app that talks to the KickSpark API over REST. It has no database access and holds no secrets.

## Commands

| Command | Description |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Dev server on http://localhost:3001 |
| `npm run build` | Typecheck and build static files into `dist/` |
| `npm start` / `npm run preview` | Serve the built `dist/` locally on port 3001 (for verification, not production) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript project check |

## Configuration

```bash
cp .env.example .env
```

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | API base URL. Embedded at build time and **not secret** |

Your admin origin must be listed in the API's `ADMIN_URL` (or `CORS_EXTRA_ORIGINS`).

## Features

- **Dashboard:** live statistics (services, posts, drafts, team, FAQs, enquiries, unread), recent enquiries, recently updated content and quick actions.
- **About Us:** singleton editor with core values, company image and SEO fields.
- **Services, Team, Blog, FAQs:** searchable, sortable, paginated tables with status filters; create/edit forms; publish/unpublish; featured toggles; delete confirmations; reordering dialogs.
- **Blog:** TipTap editor (headings, bold/italic/underline/strike, lists, quotes, code blocks, tables, links, inline image upload), draft/publish workflow, scheduling via publish date, categories and tags.
- **Contact settings:** company contact details and social links.
- **Enquiries:** inbox/unread/read/replied/archived views, search, detail dialog (opening marks it as read), mark replied, archive, delete, reply by email.
- **Media:** drag-and-drop image upload with local preview and progress, plus a media library to reuse or delete images (deletion is blocked while an image is in use).
- **UX:** loading skeletons, empty and error states, toasts, accessible form errors (`aria-invalid`, `aria-describedby`), unsaved-changes warnings, responsive layout and light/dark themes.

## Authentication

- Sign-in uses `POST /auth/login`. The **access token is kept only in memory**; the refresh token is an `HttpOnly` cookie set by the API.
- On page load the app restores the session with `POST /auth/refresh`.
- Any `401` triggers a single shared refresh and a retry; if refresh fails, the user is signed out with a "session expired" notice.
- All requests send `X-Requested-With: XMLHttpRequest`, which the API's CSRF check requires on cookie endpoints.
- Create the first administrator in the backend with `npm run create-admin`.

## Structure

```
src/
├── components/
│   ├── ui/        shadcn/ui primitives (button, input, dialog, select, table, tabs, …)
│   ├── common/    reusable building blocks (tables toolbar, pagination, form fields, image upload, media library, …)
│   ├── editor/    TipTap rich text editor
│   └── layout/    sidebar layout, protected route
├── context/       auth and theme providers
├── hooks/         URL-synced table state, debounce
├── lib/           axios client and token handling, API resources, schemas, utilities
├── pages/         route components (lazy loaded)
└── types/         API types
```

## Troubleshooting

If `npm run build` runs out of memory on a low-memory machine, run it with `NODE_OPTIONS="--max-old-space-size=1536 --max-semi-space-size=4"`.
