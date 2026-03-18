# Supabase Integration Guide

**Project**: Control Center Dashboard
**Database**: Migrating from local PostgreSQL to Supabase
**Deploy**: Vercel

---

## Overview

This guide will help you:
1. Create a Supabase project (or use existing)
2. Migrate your Prisma schema to Supabase
3. Configure environment variables
4. Deploy to Vercel with Supabase

---

## Step 1: Create Supabase Project

### Option A: Create New Project

1. Go to: https://supabase.com/dashboard
2. Click "New Project"
3. Fill in:
   - **Name**: `control-center` (or your preference)
   - **Database Password**: (save this securely!)
   - **Region**: Choose closest to your users
4. Click "Create new project"
5. Wait 2-3 minutes for provisioning

### Option B: Use Existing Project

If you already have a Supabase project, note down:
- Project Reference ID
- Database Password

---

## Step 2: Link Project to Supabase

From the `control-center` directory:

```bash
cd ~/clawd/control-center

# Link to your Supabase project
supabase link --project-ref YOUR_PROJECT_REF

# You'll be prompted for your database password
```

**Find Your Project Reference**:
- Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/settings/general
- Look for "Reference ID" under Project Settings

---

## Step 3: Push Database Schema

The Prisma schema has been converted to a Supabase migration.

```bash
cd ~/clawd/control-center

# Push the migration to Supabase
supabase db push

# This will create all tables, enums, and relationships
```

**What gets created**:
- User authentication tables
- Skills management (Skill, SkillVersion, SkillFile)
- Ingest jobs tracking
- Audit logs
- Execution OS (Cards, Agents, AgentRuns)
- Learning and artifacts
- Metrics and weekly rollups

---

## Step 4: Get Database Credentials

```bash
# Get your connection string
supabase status

# Or visit: https://supabase.com/dashboard/project/YOUR_PROJECT/settings/database
```

You'll need:
- **Connection String (Pooler)**: For Prisma (Vercel)
- **Direct Connection**: For migrations
- **API URL**: For Supabase client
- **Anon Key**: For public API access
- **Service Role Key**: For admin operations (keep secret!)

---

## Step 5: Update Environment Variables

### Local Development (.env)

Update `~/clawd/control-center/.env`:

```bash
# Supabase Database (Pooler for Prisma)
DATABASE_URL="postgresql://postgres.YOUR_PROJECT_REF:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Supabase Direct Connection (for migrations)
DIRECT_URL="postgresql://postgres.YOUR_PROJECT_REF:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Supabase API
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# Keep existing
REDIS_URL="redis://localhost:6380"
NEXTAUTH_URL="http://localhost:3001"
NEXTAUTH_SECRET="replace-me"
STORAGE_ROOT="./storage"
MAX_ZIP_BYTES="52428800"
MAX_EXTRACTED_BYTES="262144000"
ALLOWED_EXTENSIONS=".md,.txt,.json,.js,.ts,.tsx,.mjs,.cjs,.py,.yml,.yaml,.png,.jpg,.jpeg,.gif,.webp,.pdf"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="admin123!"
LOG_RETENTION_DAYS="14"
```

### Update Prisma Schema

Edit `prisma/schema.prisma` and add `directUrl`:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

---

## Step 6: Generate Prisma Client

```bash
cd ~/clawd/control-center

# Generate Prisma client for Supabase
npm run prisma:generate

# Run seed data (optional)
npm run db:seed
```

---

## Step 7: Test Locally

```bash
cd ~/clawd/control-center

# Start development server
npm run dev

# Visit: http://localhost:3001
# Try logging in with ADMIN_EMAIL/ADMIN_PASSWORD
```

---

## Step 8: Configure Vercel

### Option A: Via Vercel Dashboard

1. Go to: https://vercel.com/dashboard
2. Find your `control-center` project (or import from GitHub)
3. Go to: Settings -> Environment Variables
4. Add these variables:

```
DATABASE_URL=postgresql://postgres.YOUR_PROJECT_REF:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.YOUR_PROJECT_REF:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXTAUTH_URL=https://your-vercel-app.vercel.app
NEXTAUTH_SECRET=your-secret-here
STORAGE_ROOT=./storage
MAX_ZIP_BYTES=52428800
MAX_EXTRACTED_BYTES=262144000
ALLOWED_EXTENSIONS=.md,.txt,.json,.js,.ts,.tsx,.mjs,.cjs,.py,.yml,.yaml,.png,.jpg,.jpeg,.gif,.webp,.pdf
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123!
LOG_RETENTION_DAYS=14
```

5. Save and redeploy

### Option B: Via Vercel CLI

```bash
cd ~/clawd/control-center

# Install Vercel CLI if needed
npm i -g vercel

# Login
vercel login

# Link project
vercel link

# Add environment variables
vercel env add DATABASE_URL
vercel env add DIRECT_URL
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
# ... add all other variables

# Deploy
vercel --prod
```

---

## Step 9: Verify Deployment

1. Visit your Vercel URL (e.g., `https://zeus-zeta.vercel.app`)
2. Try logging in
3. Check Supabase Dashboard -> Table Editor to see data

---

## Troubleshooting

### Connection Pooling Errors

If you see "prepared statement already exists":

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

Add `?pgbouncer=true` to DATABASE_URL.

### Migration Issues

If migrations fail:

```bash
# Reset and push again
supabase db reset
supabase db push
```

### Vercel Build Fails

Check build logs:
```bash
vercel logs
```

Common issues:
- Missing environment variables
- Prisma client not generated (add to build command)

---

## Database Management

### View Data

```bash
# Open Supabase Studio
supabase dashboard

# Or visit: https://supabase.com/dashboard/project/YOUR_PROJECT/editor
```

### Run Queries

```bash
# SQL Editor in dashboard
# Or: https://supabase.com/dashboard/project/YOUR_PROJECT/sql
```

### Backup

Supabase automatically backs up daily. Manual backup:

```bash
supabase db dump -f backup.sql
```

---

## Next Steps

1. **Row Level Security (RLS)**: Enable RLS for tables
   - Visit: https://supabase.com/dashboard/project/YOUR_PROJECT/auth/policies
   - Create policies for User, Card, Skill tables

2. **Storage**: Use Supabase Storage for skill files
   - Create bucket: `skill-versions`
   - Update storage paths in code

3. **Realtime**: Enable realtime for Cards/AgentRuns
   - For live dashboard updates

4. **Functions**: Deploy Edge Functions for workers
   - Replace BullMQ with Supabase Edge Functions

---

## Quick Reference

### Supabase Commands

```bash
supabase status              # Check local/remote status
supabase db push             # Push migrations
supabase db reset            # Reset local DB
supabase db dump             # Backup database
supabase gen types typescript # Generate TypeScript types
```

### Useful Links

- Dashboard: https://supabase.com/dashboard
- Docs: https://supabase.com/docs
- CLI Docs: https://supabase.com/docs/guides/cli

---

**Created**: 2026-02-02
**Status**: Ready for deployment
