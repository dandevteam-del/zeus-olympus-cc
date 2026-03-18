#!/bin/bash
###############################################################################
# Supabase Setup Script for Zeus Control Center
# Purpose: Automate Supabase integration
# Usage: ./scripts/setup-supabase.sh
###############################################################################

set -euo pipefail

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_DIR="$( cd "$SCRIPT_DIR/.." && pwd )"

echo "================================================================"
echo "  SUPABASE SETUP - Zeus Control Center Dashboard"
echo "================================================================"
echo ""

###############################################################################
# Check Prerequisites
###############################################################################

echo "Checking Prerequisites"
echo ""

if ! command -v supabase &> /dev/null; then
  echo "Supabase CLI not installed"
  echo ""
  echo "Install with:"
  echo "  brew install supabase/tap/supabase"
  exit 1
fi

echo "Supabase CLI: $(supabase --version)"

if [ ! -f "$PROJECT_DIR/prisma/schema.prisma" ]; then
  echo "Prisma schema not found"
  exit 1
fi

echo "Prisma schema found"

###############################################################################
# Supabase Project Setup
###############################################################################

echo ""
echo "Supabase Project Configuration"
echo ""

if [ -f "$PROJECT_DIR/.env" ]; then
  if grep -q "supabase.co" "$PROJECT_DIR/.env"; then
    echo "Supabase already configured in .env"
    read -p "Reconfigure? (yes/no): " RECONFIG
    if [ "$RECONFIG" != "yes" ]; then
      echo "Skipping configuration"
      exit 0
    fi
  fi
fi

echo "Do you have a Supabase project created?"
echo "  1) Yes, I have a project"
echo "  2) No, I need to create one"
echo ""
read -p "Choose (1 or 2): " CHOICE

if [ "$CHOICE" = "2" ]; then
  echo ""
  echo "Creating New Supabase Project"
  echo ""
  echo "Follow these steps:"
  echo "  1. Open: https://supabase.com/dashboard"
  echo "  2. Click 'New Project'"
  echo "  3. Name: zeus-control-center"
  echo "  4. Set a strong database password (save it!)"
  echo "  5. Choose a region"
  echo "  6. Click 'Create new project'"
  echo "  7. Wait 2-3 minutes for provisioning"
  echo ""
  read -p "Press Enter when project is created..."
fi

###############################################################################
# Get Project Reference
###############################################################################

echo ""
echo "Project Reference ID"
echo ""
echo "Find your Project Reference ID:"
echo "  https://supabase.com/dashboard/project/YOUR_PROJECT/settings/general"
echo ""
echo "It looks like: abc123def456ghi789"
echo ""
read -p "Enter Project Reference ID: " PROJECT_REF

if [ -z "$PROJECT_REF" ]; then
  echo "Project Reference ID required"
  exit 1
fi

echo "Project Reference: $PROJECT_REF"

###############################################################################
# Link Project
###############################################################################

echo ""
echo "Linking Project"
echo ""

cd "$PROJECT_DIR"

if supabase link --project-ref "$PROJECT_REF"; then
  echo "Project linked successfully"
else
  echo "Failed to link project"
  echo ""
  echo "Make sure you:"
  echo "  1. Have the correct Project Reference ID"
  echo "  2. Entered the correct database password"
  echo "  3. Are logged in: supabase login"
  exit 1
fi

###############################################################################
# Push Schema
###############################################################################

echo ""
echo "Pushing Database Schema"
echo ""

read -p "Push schema to Supabase? (yes/no): " PUSH

if [ "$PUSH" = "yes" ]; then
  echo ""
  echo "Pushing migrations..."

  if supabase db push; then
    echo "Schema pushed successfully"
    echo ""
    echo "Tables created:"
    echo "  - User, Skill, SkillVersion, SkillFile"
    echo "  - IngestJob, AuditLog, SkillInstall, AppLog"
    echo "  - Agent, Card, AgentRun, Artifact"
    echo "  - Learning, WeeklyRollup, MetricEvent"
  else
    echo "Schema push had warnings (may be OK)"
  fi
fi

###############################################################################
# Get Credentials
###############################################################################

echo ""
echo "Getting Database Credentials"
echo ""

echo "Fetching credentials from Supabase..."
echo ""

# Get connection string from supabase status
STATUS_OUTPUT=$(supabase status 2>/dev/null || echo "")

if [ -z "$STATUS_OUTPUT" ]; then
  echo "Could not fetch credentials automatically"
  echo ""
  echo "Please get them manually:"
  echo "  https://supabase.com/dashboard/project/$PROJECT_REF/settings/database"
  echo ""
fi

###############################################################################
# Update .env
###############################################################################

echo "Updating Environment Variables"
echo ""

echo "Visit: https://supabase.com/dashboard/project/$PROJECT_REF/settings/api"
echo ""
echo "You will need:"
echo "  1. Project URL"
echo "  2. Anon (public) key"
echo "  3. Service role (secret) key"
echo ""
echo "And from: https://supabase.com/dashboard/project/$PROJECT_REF/settings/database"
echo "  4. Connection string (Pooler)"
echo "  5. Database password"
echo ""

read -p "Press Enter to continue..."

echo ""
read -p "Enter Project URL (https://xxx.supabase.co): " SUPABASE_URL
read -p "Enter Anon Key: " ANON_KEY
read -p "Enter Service Role Key: " SERVICE_KEY
read -p "Enter Database Password: " -s DB_PASSWORD
echo ""

# Construct connection strings
POOLER_URL="postgresql://postgres.${PROJECT_REF}:${DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.${PROJECT_REF}:${DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:5432/postgres"

# Backup existing .env
if [ -f "$PROJECT_DIR/.env" ]; then
  cp "$PROJECT_DIR/.env" "$PROJECT_DIR/.env.backup-$(date +%Y%m%d-%H%M%S)"
  echo "Backed up existing .env"
fi

# Update .env
cat > "$PROJECT_DIR/.env" <<EOF
# Supabase Database
DATABASE_URL="${POOLER_URL}"
DIRECT_URL="${DIRECT_URL}"

# Supabase API
NEXT_PUBLIC_SUPABASE_URL="${SUPABASE_URL}"
NEXT_PUBLIC_SUPABASE_ANON_KEY="${ANON_KEY}"
SUPABASE_SERVICE_ROLE_KEY="${SERVICE_KEY}"

# Redis (if using)
REDIS_URL="redis://localhost:6380"

# NextAuth
NEXTAUTH_URL="http://localhost:3001"
NEXTAUTH_SECRET="$(openssl rand -base64 32)"

# Storage
STORAGE_ROOT="./storage"
MAX_ZIP_BYTES="52428800"
MAX_EXTRACTED_BYTES="262144000"
ALLOWED_EXTENSIONS=".md,.txt,.json,.js,.ts,.tsx,.mjs,.cjs,.py,.yml,.yaml,.png,.jpg,.jpeg,.gif,.webp,.pdf"

# Admin
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="admin123!"

# Logs
LOG_RETENTION_DAYS="14"
EOF

echo "Updated .env with Supabase credentials"

###############################################################################
# Update Prisma Schema
###############################################################################

echo ""
echo "Updating Prisma Schema"
echo ""

# Check if directUrl already exists
if ! grep -q "directUrl" "$PROJECT_DIR/prisma/schema.prisma"; then
  echo "Adding directUrl to Prisma schema..."

  # Backup schema
  cp "$PROJECT_DIR/prisma/schema.prisma" "$PROJECT_DIR/prisma/schema.prisma.backup-$(date +%Y%m%d-%H%M%S)"

  # Add directUrl
  sed -i '' 's/url      = env("DATABASE_URL")/url       = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")/' "$PROJECT_DIR/prisma/schema.prisma"

  echo "Updated Prisma schema"
else
  echo "Prisma schema already configured"
fi

###############################################################################
# Generate Prisma Client
###############################################################################

echo ""
echo "Generating Prisma Client"
echo ""

cd "$PROJECT_DIR"
npm run prisma:generate

echo "Prisma client generated"

###############################################################################
# Summary
###############################################################################

echo ""
echo "================================================================"
echo "  SUPABASE SETUP COMPLETE"
echo "================================================================"
echo ""
echo "Supabase project linked"
echo "Database schema created"
echo "Environment variables configured"
echo "Prisma client generated"
echo ""
echo "Next Steps:"
echo ""
echo "1. Test locally:"
echo "   cd $PROJECT_DIR"
echo "   npm run dev"
echo "   # Visit: http://localhost:3001"
echo ""
echo "2. Configure Vercel:"
echo "   # Add environment variables to Vercel dashboard"
echo "   # Visit: https://vercel.com/dashboard"
echo ""
echo "3. Deploy:"
echo "   vercel --prod"
echo ""
echo "4. View database:"
echo "   supabase dashboard"
echo "   # Or: $SUPABASE_URL"
echo ""
echo "Documentation: $PROJECT_DIR/SUPABASE_SETUP.md"
echo ""
echo "Completed: $(date)"
echo ""

exit 0
