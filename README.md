# DSA Tracker

A fullstack DSA practice tracker built with Next.js App Router, featuring modern card-based UI, MongoDB integration, and production-ready architecture.

## Features

- **Modern Card UI**: Clean, premium card-based problem list (no tables)
- **Real-time Filters**: Instant search and filtering by difficulty, topic, company
- **Progress Tracking**: Solved/bookmarked status with optimistic updates
- **Dashboard**: Stats, progress charts, and activity feed
- **Dark Theme**: Beautiful dark mode with smooth animations
- **Mobile Responsive**: Cards adapt perfectly to mobile screens
- **Server Actions**: Next.js API routes with MongoDB/Mongoose
- **TypeScript**: Full type safety throughout

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **UI**: shadcn/ui, Radix UI, Lucide Icons
- **State**: Zustand, TanStack Query
- **Backend**: Next.js API Routes, MongoDB, Mongoose
- **Styling**: Tailwind CSS with custom design tokens

## Project Structure

```
app/
├── api/                    # API routes
│   ├── problems/          # GET /api/problems
│   ├── progress/[id]/     # PATCH /api/progress/[id]
│   └── stats/             # GET /api/stats
├── dashboard/             # Dashboard page
├── sheet/[type]/          # Sheet pages (a2z, sde, core)
└── layout.tsx             # Root layout with AppShell

components/
├── ui/                    # shadcn/ui components
├── app-shell.tsx          # Sidebar navigation
├── problem-card.tsx       # Problem card component
├── problem-list.tsx       # Problem list with filters
├── stats-cards.tsx        # Dashboard stats
└── filters.tsx            # Search and filter controls

lib/
├── db.ts                  # MongoDB connection
└── utils.ts               # Utility functions

models/
├── Problem.ts             # Problem schema
└── Progress.ts            # Progress schema

store/
└── index.ts               # Zustand store

types/
└── index.ts               # TypeScript types
```

## Local Setup

1. **Clone and install**:

```bash
git clone <repo>
cd dsa-tracker
npm install
```

2. **Environment setup**:

```bash
cp .env.local.example .env.local
# Edit .env.local with your MongoDB URI
```

3. **Seed database**:

```bash
npm run seed
```

4. **Start development**:

```bash
npm run dev
```

## Database Schema

### Problem
- `title`: string
- `link`: string
- `difficulty`: "Easy" | "Medium" | "Hard"
- `topic`: string
- `companies`: string[]
- `sheet`: "a2z" | "sde" | "core"
- `order`: number

### Progress
- `problemId`: ObjectId
- `solved`: boolean
- `bookmarked`: boolean
- `notes`: string
- `updatedAt`: Date

## API Routes

- `GET /api/problems?sheet=a2z&difficulty=Easy&topic=Array`
- `PATCH /api/progress/[id]` - Update solved/bookmarked status
- `GET /api/stats` - Dashboard statistics

## Design Philosophy

- **Premium SaaS Quality**: Rounded corners, soft shadows, hover animations
- **Card-Based Layout**: Modern alternative to traditional tables
- **Optimistic Updates**: Instant UI feedback with server sync
- **Mobile-First**: Responsive design that works on all devices
- **Performance**: Server components, caching, minimal re-renders

## Contributing

Built for developers who practice DSA daily. Focus on clean code, great UX, and reliable performance.
```

2. Create environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

3. Update the backend env with your MongoDB Atlas URI and JWT secret.

4. Seed starter problems and sheets:

```bash
npm run seed
```

5. Start the app:

```bash
npm run dev
```

Frontend runs on `http://localhost:3000` and backend runs on `http://localhost:5001`.

## Scripts

- `npm run dev` - run frontend and backend together
- `npm run build` - production build for both apps
- `npm run typecheck` - TypeScript validation for both apps
- `npm run seed` - seed starter problems and default sheets

## API Summary

### Auth

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PATCH /api/auth/profile`

### Problems

- `GET /api/problems`
- `POST /api/problems`

### Sheets

- `GET /api/sheets`
- `GET /api/sheets/:id`
- `POST /api/sheets`

### Progress

- `GET /api/progress`
- `POST /api/progress/update`
- `PATCH /api/progress/:id`

### Dashboard

- `GET /api/dashboard`

## Deployment Notes

- Frontend: deploy `frontend/` to Vercel
- Backend: deploy `backend/` to Render or Railway
- Database: MongoDB Atlas
- Set `CLIENT_URL` on the backend to your deployed frontend URL
- Set `NEXT_PUBLIC_API_URL` on the frontend to your deployed backend API base URL
- In production, use a strong `JWT_SECRET` and `sameSite=none` cookies over HTTPS

## Verification

Validated locally with:

```bash
npm run typecheck
npm run build
```

# DSA-Tracker
# DSA-Tracker
# DSA-Tracker
