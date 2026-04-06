# DSA Tracker

A Next.js App Router DSA practice tracker with MongoDB, auth, solved/bookmarked progress, notes, filters, and per-user dashboards.

## Features

- Email/password signup and login with JWT cookie auth
- Per-user solved, bookmarked, and notes progress
- Dashboard with stats, progress overview, and recent activity
- A2Z, SDE, and Core sheets with search, difficulty, topic, and company filters
- Solved and Bookmarks pages
- Client-side pagination with cached sheet data

## Tech Stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- TanStack Query
- Zustand
- MongoDB + Mongoose

## Project Structure

```text
app/
  api/
    auth/
    problems/
    progress/
    stats/
  bookmarks/
  dashboard/
  login/
  sheet/[type]/
  signup/
  solved/

components/
  app-shell.tsx
  auth-form.tsx
  filters.tsx
  problem-card.tsx
  problem-list.tsx
  solved-list.tsx
  stats-cards.tsx
  recent-activity.tsx
  progress-chart.tsx
  ui/

hooks/
  use-auth-user.ts

lib/
  auth.ts
  client-fetch.ts
  db.ts
  progress.ts
  query-keys.ts

models/
  Problem.ts
  Progress.ts
  User.ts
```

## Environment Setup

Create `.env.local` from the example:

```bash
cp .env.local.example .env.local
```

Required variables:

- `MONGODB_URI`
- `MONGODB_DB_NAME`
- `JWT_SECRET`

Example values are in [.env.local.example](/Users/badal/Downloads/DSA-Tracker-fixed/.env.local.example).

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Seed the database:

```bash
npm run seed
```

3. Start the dev server:

```bash
npm run dev
```

The app runs on `http://localhost:3000`.

## Important Development Note

Do not run `npm run build` at the same time as `npm run dev` in the same workspace. Both commands write to `.next`, and running them together can corrupt local build artifacts.

## Main API Routes

### Auth

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Problems

- `GET /api/problems`

### Progress

- `GET /api/progress`
- `GET /api/progress/[id]`
- `PATCH /api/progress/[id]`

### Stats

- `GET /api/stats`

## Verification

```bash
npm run typecheck
npm run build
```
