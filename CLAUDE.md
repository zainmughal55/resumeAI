# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Overview

**ResumeAI** — A SaaS platform where users upload their resume and receive two AI-optimized outputs:
1. A polished, Google Docs-style PDF resume
2. An ATS (Applicant Tracking System) optimized PDF resume

The platform includes user authentication, a subscription/pricing system, a file upload pipeline, AI-powered skill analysis, and PDF generation.

---

## Monorepo Structure

```
resume-optimizer/
├── frontend/        # Next.js 14 (App Router) — deployed on Vercel
├── backend/         # Node.js + Express API — deployed on Render.com
└── shared/          # Shared TypeScript types used by both
```

---

## Commands

### Frontend (Next.js)

```bash
cd frontend
npm install              # Install dependencies
npm run dev              # Start dev server at http://localhost:3000
npm run build            # Production build
npm run lint             # ESLint
npm run type-check       # tsc --noEmit
```

### Backend (Express)

```bash
cd backend
npm install              # Install dependencies
npm run dev              # Start with ts-node-dev (hot reload) at :5000
npm run build            # Compile TypeScript → dist/
npm run start            # Run compiled dist/server.js
npm run lint             # ESLint
npm run type-check       # tsc --noEmit
```

### Run a single test

```bash
cd backend && npm test -- --testPathPattern=auth.test.ts
cd frontend && npm test -- --testPathPattern=LoginForm.test.tsx
```

---

## Architecture

### Frontend — Next.js 14 App Router

Route groups control layout and auth:

- `(public)` — Landing page, Pricing page. No auth required.
- `(auth)` — Login, Register. Redirects to dashboard if already logged in.
- `(protected)` — Dashboard, Resume detail page. Protected by `middleware.ts` which reads the JWT access token cookie and redirects unauthenticated users to `/login`.

**Key files:**
- `middleware.ts` — Edge middleware for route protection. Reads `accessToken` cookie.
- `lib/api.ts` — Axios instance. Handles 401 → refresh token flow silently.
- `stores/authStore.ts` — Zustand store for user state (user object, plan).
- `stores/resumeStore.ts` — Zustand store for resume processing state and history.

**Data fetching pattern:** SWR with `refreshInterval` for polling resume status (4s when `status` is in `['uploaded','parsing','analyzing','generating']`, 0 when done/failed).

### Backend — Express API

```
src/
├── config/          # db.ts, env.ts (Zod-validated), cloudinary.ts
├── controllers/     # Thin — validate input, call service, send response
├── middleware/      # authMiddleware (JWT), errorHandler, rateLimiter, multer upload
├── models/          # User, Resume, Subscription (Mongoose)
├── routes/          # Mounted under /api/v1/
├── services/
│   ├── aiService.ts         # Google Gemini calls (analyze + rewrite)
│   ├── resumeParser.ts      # pdf-parse + mammoth → structured sections
│   ├── pdfGenerator.ts      # Puppeteer → PDF Buffer
│   ├── cloudinaryService.ts # uploadBuffer / deleteFile
│   └── paymentService.ts    # Lemon Squeezy checkout + webhook verification
└── utils/
    ├── ApiError.ts      # Custom error with statusCode
    ├── asyncHandler.ts  # Wraps async handlers, forwards errors
    └── logger.ts        # Winston (never use console.log)
```

**Error handling:** All controllers use `asyncHandler`. Services throw `new ApiError(statusCode, message)`. Global `errorHandler` sends `{ success: false, message, errors? }`.

**Auth:** Two JWT tokens — `accessToken` (15 min, httpOnly cookie) + `refreshToken` (7 days, httpOnly cookie). `/auth/refresh-token` silently reissues. Never store tokens in `localStorage`.

### Database — MongoDB Atlas (Free M0)

- **users** — Auth credentials, plan (`free|basic|pro`), `usageThisMonth`, `usageResetAt`.
- **resumes** — Full lifecycle: original file URL, parsed sections, AI analysis, generated PDF URLs, status.
- **subscriptions** — Lemon Squeezy subscription records (`lsSubscriptionId`).

Usage gate: `resumeController` checks `user.usageThisMonth >= PLAN_LIMITS[user.plan]` before starting the AI pipeline.

### AI Resume Pipeline (aiService.ts)

Uses **Google Gemini `gemini-2.0-flash-lite`** — free tier, 1,500 req/day, no credit card.

`callAI(systemPrompt, userContent)` returns `unknown`. Each function parses the response with its own Zod schema using `.catch()` fallbacks (not `.default()`) so output types are always non-optional.

Steps run inside `runPipeline()` in `resumeController.ts`:
1. Fetch original file from Cloudinary → parse with `resumeParser.ts`
2. `analyzeResume()` — skill detection, gap analysis, ATS score, suggestions
3. `rewriteForPolished()` + `rewriteForATS()` — parallel Gemini calls
4. `generatePolishedPDF()` + `generateATSPDF()` — parallel Puppeteer renders
5. Upload both PDFs to Cloudinary, save URLs to MongoDB

### Payment — Lemon Squeezy

Chosen because: works in Pakistan, acts as merchant of record, has test mode, no npm SDK required.

- `paymentService.ts` calls the Lemon Squeezy REST API directly with `node-fetch` (no SDK).
- `createCheckoutUrl()` — creates a hosted checkout and returns the redirect URL.
- `verifyWebhookSignature()` — HMAC-SHA256 verification using `X-Signature` header.
- Webhook events handled: `subscription_created`, `subscription_updated`, `subscription_cancelled`, `subscription_expired`.
- `custom_data.user_id` and `custom_data.plan` are passed through checkout metadata and returned in webhooks.
- Free plan users skip Lemon Squeezy entirely — plan stays `"free"` set at registration.

---

## Technology Stack

| Concern | Choice |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, shadcn/ui |
| State | Zustand (client), SWR (polling) |
| Forms + Validation | React Hook Form + Zod |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas (free M0), Mongoose ODM |
| Auth | JWT (httpOnly cookies), bcrypt |
| File Storage | Cloudinary (free 25 GB) |
| Resume Parsing | pdf-parse (PDF), mammoth (DOCX) |
| AI | Google Gemini `gemini-2.0-flash-lite` (free 1,500 req/day) |
| PDF Generation | Puppeteer (headless Chrome) |
| Payments | Lemon Squeezy REST API (works in Pakistan, test mode) |
| Email | Resend (free 3,000/month) |
| Frontend Deploy | Vercel |
| Backend Deploy | Render.com (free web service) |

---

## Environment Variables

### Backend (`backend/.env`)

```
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_ACCESS_SECRET=...           # min 32 chars
JWT_REFRESH_SECRET=...          # min 32 chars
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
GEMINI_API_KEY=...              # aistudio.google.com → Get API Key (free, no card)
LEMONSQUEEZY_API_KEY=...        # app.lemonsqueezy.com → Settings → API
LEMONSQUEEZY_WEBHOOK_SECRET=... # Settings → Webhooks → signing secret
LEMONSQUEEZY_STORE_ID=...       # numeric store ID from URL
LEMONSQUEEZY_BASIC_VARIANT_ID=... # variant ID for Basic plan
LEMONSQUEEZY_PRO_VARIANT_ID=...   # variant ID for Pro plan
RESEND_API_KEY=...
FRONTEND_URL=http://localhost:3000
```

### Frontend (`frontend/.env.local`)

```
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

---

## Coding Standards

### TypeScript

- `strict: true` in both `tsconfig.json`. No `any` without a comment.
- All API shapes in `shared/types/`. Import from there in both frontend and backend.
- Use `.catch(fallback)` not `.default(fallback)` in Zod schemas passed through generic functions — `.default()` makes inferred types optional, `.catch()` keeps them required.

### API Response Shape

```ts
{ success: true, data: T, message?: string }       // success
{ success: false, message: string, errors?: [] }    // error
```

### Service Layer Rule

Controllers never contain business logic. Services never import Express types. This keeps services independently testable.

### File Upload Rule

Files stream from multer memory storage directly to Cloudinary via `upload_stream`. Files are never written to disk.

---

## Plugins, Tools, and Libraries

### Backend npm packages

- `express`, `cors`, `helmet`, `morgan` — HTTP server + security
- `mongoose`, `bcryptjs`, `jsonwebtoken`, `cookie-parser` — DB + auth
- `multer` — multipart file upload (memory storage)
- `cloudinary` — file storage SDK
- `pdf-parse`, `mammoth` — resume text extraction
- `@google/generative-ai` — Gemini AI SDK
- `puppeteer` — headless Chrome → PDF
- `node-fetch` — Lemon Squeezy REST API calls
- `resend` — transactional email
- `zod`, `winston`, `express-rate-limit`, `ts-node-dev`

### Frontend npm packages

- `next`, `react`, `tailwindcss`, `@radix-ui/*` — UI framework
- `zustand` — global state
- `react-hook-form`, `@hookform/resolvers`, `zod` — forms
- `axios` — HTTP client with auto token-refresh interceptor
- `swr` — data fetching + resume status polling
- `react-dropzone` — drag-and-drop file upload UI
- `lucide-react` — icons

### MCP Servers

- **mcp__atlassian** — Jira/Confluence for issue tracking during development.

---

## Pricing Plan Limits

Defined in `shared/types/plans.ts`, imported by both backend (enforcement) and frontend (display):

```ts
export const PLAN_LIMITS = {
  free:  { optimizationsPerMonth: 1  },
  basic: { optimizationsPerMonth: 10 },
  pro:   { optimizationsPerMonth: Infinity },
} as const;
```

---

## Deployment Notes

- **MongoDB Atlas**: Free M0 cluster. Whitelist `0.0.0.0/0` for Render.com dynamic IPs.
- **Cloudinary**: Originals stored under `resumes/originals/`, generated PDFs under `resumes/generated/`.
- **Render.com**: Add all backend env vars in dashboard. Health check: `GET /health`.
- **Vercel**: Set `NEXT_PUBLIC_API_URL` to the Render.com URL. Add Vercel domain to backend CORS `FRONTEND_URL`.
- **Lemon Squeezy webhook**: Register `https://yourbackend.onrender.com/api/v1/payment/webhook` in LS dashboard. Listen for: `subscription_created`, `subscription_updated`, `subscription_cancelled`, `subscription_expired`.
