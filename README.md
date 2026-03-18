# Control Center Dashboard

A comprehensive dashboard for Zeus: skills management, execution OS, agent runs, and real-time monitoring.

## Features
- **Auth**: NextAuth with credentials + admin roles
- **Dashboard**: System health, queue status, real-time metrics
- **Skills Management**: Upload, version, and track skill packages
- **Execution OS**: Game-grade task management (Cards, Agents, XP)
- **Jobs Panel**: Ingest job tracking and status
- **Logs**: Database-backed logs with live streaming
- **Real-time**: Server-Sent Events (SSE) for live updates
- **Learning System**: Agent runs with artifacts and learnings

## Stack
- **Frontend**: Next.js 16 App Router (TypeScript)
- **Database**: Supabase (PostgreSQL + Prisma)
- **Queue**: Redis + BullMQ
- **Real-time**: SSE + Supabase Realtime
- **Deployment**: Vercel
- **Storage**: Supabase Storage (or local disk)

## Quick Setup (Supabase + Vercel)

### 1. Automated Setup (Recommended)

```bash
cd ~/clawd/control-center

# Setup Supabase database
./scripts/setup-supabase.sh

# Configure and deploy to Vercel
./scripts/configure-vercel.sh
```

**That's it!** The scripts will:
- Create all database tables
- Configure environment variables
- Deploy to Vercel

### 2. Manual Setup

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for detailed instructions.

---

## Local Development

### With Supabase

```bash
cd control-center

# Install dependencies
npm install

# Setup Supabase
./scripts/setup-supabase.sh

# Start development server
npm run dev

# Visit: http://localhost:3001
```

### With Docker (Legacy)

```bash
cd control-center
docker compose up --build

# Visit: http://localhost:3001
```

**Seeded admin**:
- Email: `admin@example.com`
- Password: `admin123!`

---

## Deployment

### Vercel (Recommended)

```bash
cd control-center

# Configure and deploy
./scripts/configure-vercel.sh
```

### Manual Vercel Deploy

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

---

## Database Management

### View Data

```bash
# Open Supabase Studio
supabase dashboard

# Or visit: https://supabase.com/dashboard
```

### Run Migrations

```bash
# Push new migrations
supabase db push

# Reset database
supabase db reset
```

### Backup

```bash
# Create backup
supabase db dump -f backup.sql

# Restore
psql -d DATABASE_URL -f backup.sql
```

---

## Environment Variables

See `.env.example` for all required variables.

**Required for production**:
- `DATABASE_URL` - Supabase connection string (pooler)
- `DIRECT_URL` - Supabase direct connection
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `NEXTAUTH_URL` - Production URL
- `NEXTAUTH_SECRET` - Random secret string
- `REDIS_URL` - Redis connection string (Upstash recommended)

---

## Project Structure

```
control-center/
├── src/
│   ├── app/              # Next.js App Router pages
│   ├── components/       # React components
│   └── lib/              # Utilities and database client
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── migrations/       # Database migrations
├── supabase/
│   ├── config.toml       # Supabase configuration
│   └── migrations/       # Supabase migrations
├── scripts/
│   ├── setup-supabase.sh      # Automated Supabase setup
│   ├── configure-vercel.sh    # Automated Vercel config
│   └── worker.ts              # Background job processor
├── storage/              # Local file storage
└── skills/               # Skill packages
```

---

## Documentation

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) - Complete Supabase integration guide
- [Vercel Deployment](https://vercel.com/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Prisma Docs](https://www.prisma.io/docs)
