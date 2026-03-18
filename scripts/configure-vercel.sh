#!/bin/bash
###############################################################################
# Vercel Configuration Script
# Purpose: Automate Vercel environment variable setup for Supabase
# Usage: ./scripts/configure-vercel.sh
###############################################################################

set -euo pipefail

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_DIR="$( cd "$SCRIPT_DIR/.." && pwd )"

echo "================================================================"
echo "  VERCEL CONFIGURATION - Zeus Control Center"
echo "================================================================"
echo ""

###############################################################################
# Check Prerequisites
###############################################################################

if ! command -v vercel &> /dev/null; then
  echo "Vercel CLI not installed"
  echo ""
  echo "Install with:"
  echo "  npm i -g vercel"
  echo ""
  read -p "Install now? (yes/no): " INSTALL
  if [ "$INSTALL" = "yes" ]; then
    npm i -g vercel
  else
    echo "Cancelled"
    exit 1
  fi
fi

echo "Vercel CLI: $(vercel --version)"

###############################################################################
# Load Environment Variables
###############################################################################

if [ ! -f "$PROJECT_DIR/.env" ]; then
  echo ".env file not found"
  echo ""
  echo "Run ./scripts/setup-supabase.sh first"
  exit 1
fi

echo ""
echo "Loading Environment Variables"
echo ""

# Source .env file
set -a
source "$PROJECT_DIR/.env"
set +a

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL not found in .env"
  exit 1
fi

echo "Loaded environment variables from .env"

###############################################################################
# Login to Vercel
###############################################################################

echo ""
echo "Vercel Login"
echo ""

if ! vercel whoami &> /dev/null; then
  echo "Logging in to Vercel..."
  vercel login
else
  echo "Already logged in: $(vercel whoami)"
fi

###############################################################################
# Link Project
###############################################################################

echo ""
echo "Link Vercel Project"
echo ""

cd "$PROJECT_DIR"

if [ ! -d ".vercel" ]; then
  echo "Linking project..."
  vercel link
else
  echo "Project already linked"
fi

###############################################################################
# Configure Environment Variables
###############################################################################

echo ""
echo "Setting Environment Variables"
echo ""

echo "This will set environment variables for:"
echo "  - Production"
echo "  - Preview"
echo "  - Development"
echo ""
read -p "Continue? (yes/no): " CONTINUE

if [ "$CONTINUE" != "yes" ]; then
  echo "Cancelled"
  exit 0
fi

# Function to add environment variable
add_env_var() {
  local VAR_NAME=$1
  local VAR_VALUE=$2

  if [ -z "$VAR_VALUE" ]; then
    echo "Skipping $VAR_NAME (empty)"
    return
  fi

  echo "Adding $VAR_NAME..."
  echo "$VAR_VALUE" | vercel env add "$VAR_NAME" production preview development --force 2>&1 | grep -v "Error: The environment variable" || true
}

# Database
add_env_var "DATABASE_URL" "$DATABASE_URL"
add_env_var "DIRECT_URL" "${DIRECT_URL:-}"

# Supabase API
add_env_var "NEXT_PUBLIC_SUPABASE_URL" "${NEXT_PUBLIC_SUPABASE_URL:-}"
add_env_var "NEXT_PUBLIC_SUPABASE_ANON_KEY" "${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}"
add_env_var "SUPABASE_SERVICE_ROLE_KEY" "${SUPABASE_SERVICE_ROLE_KEY:-}"

# NextAuth
echo ""
echo "NEXTAUTH_URL should be your production URL"
read -p "Enter production URL (e.g., https://zeus-cc.vercel.app): " PROD_URL
add_env_var "NEXTAUTH_URL" "$PROD_URL"

echo ""
echo "NEXTAUTH_SECRET should be a secure random string"
read -p "Use random secret? (yes/no): " USE_RANDOM
if [ "$USE_RANDOM" = "yes" ]; then
  NEXTAUTH_SECRET=$(openssl rand -base64 32)
  add_env_var "NEXTAUTH_SECRET" "$NEXTAUTH_SECRET"
else
  read -p "Enter NEXTAUTH_SECRET: " NEXTAUTH_SECRET_INPUT
  add_env_var "NEXTAUTH_SECRET" "$NEXTAUTH_SECRET_INPUT"
fi

# Redis (optional)
if [ -n "${REDIS_URL:-}" ]; then
  echo ""
  echo "Found Redis URL: $REDIS_URL"
  echo "This is localhost - you will need a hosted Redis for production"
  echo ""
  echo "Options:"
  echo "  1. Upstash Redis: https://upstash.com/"
  echo "  2. Redis Cloud: https://redis.com/cloud/"
  echo "  3. Skip for now"
  echo ""
  read -p "Add Redis URL? (yes/no): " ADD_REDIS
  if [ "$ADD_REDIS" = "yes" ]; then
    read -p "Enter production Redis URL: " PROD_REDIS_URL
    add_env_var "REDIS_URL" "$PROD_REDIS_URL"
  fi
fi

# Storage
add_env_var "STORAGE_ROOT" "${STORAGE_ROOT:-./storage}"
add_env_var "MAX_ZIP_BYTES" "${MAX_ZIP_BYTES:-52428800}"
add_env_var "MAX_EXTRACTED_BYTES" "${MAX_EXTRACTED_BYTES:-262144000}"
add_env_var "ALLOWED_EXTENSIONS" "${ALLOWED_EXTENSIONS:-.md,.txt,.json,.js,.ts,.tsx,.mjs,.cjs,.py,.yml,.yaml,.png,.jpg,.jpeg,.gif,.webp,.pdf}"

# Admin
add_env_var "ADMIN_EMAIL" "${ADMIN_EMAIL:-admin@example.com}"
add_env_var "ADMIN_PASSWORD" "${ADMIN_PASSWORD:-admin123!}"

# Logs
add_env_var "LOG_RETENTION_DAYS" "${LOG_RETENTION_DAYS:-14}"

echo ""
echo "Environment variables configured"

###############################################################################
# Deploy
###############################################################################

echo ""
echo "Deploy to Production"
echo ""

read -p "Deploy now? (yes/no): " DEPLOY

if [ "$DEPLOY" = "yes" ]; then
  echo ""
  echo "Deploying..."
  vercel --prod

  echo ""
  echo "Deployed to production"
else
  echo "Skipping deployment"
  echo ""
  echo "To deploy later:"
  echo "  cd $PROJECT_DIR"
  echo "  vercel --prod"
fi

###############################################################################
# Summary
###############################################################################

echo ""
echo "================================================================"
echo "  VERCEL CONFIGURATION COMPLETE"
echo "================================================================"
echo ""
echo "Vercel project linked"
echo "Environment variables configured"
echo ""
echo "Next Steps:"
echo ""
echo "1. Visit your deployment:"
echo "   $PROD_URL"
echo ""
echo "2. View deployment logs:"
echo "   vercel logs"
echo ""
echo "3. View Vercel dashboard:"
echo "   https://vercel.com/dashboard"
echo ""
echo "Completed: $(date)"
echo ""

exit 0
