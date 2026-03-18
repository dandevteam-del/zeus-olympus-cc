/**
 * Master Control API - Feature Flags
 *
 * Admin-only endpoint for controlling customer features.
 * TODO: Add Customer and FeatureFlag models to Prisma schema to enable.
 */

import { NextRequest, NextResponse } from 'next/server';

const STUB = { error: 'Feature flags not yet configured — add Customer + FeatureFlag models to schema' };

export async function GET(_req: NextRequest) {
  return NextResponse.json(STUB, { status: 501 });
}

export async function POST(_req: NextRequest) {
  return NextResponse.json(STUB, { status: 501 });
}

export async function PUT(_req: NextRequest) {
  return NextResponse.json(STUB, { status: 501 });
}

export async function DELETE(_req: NextRequest) {
  return NextResponse.json(STUB, { status: 501 });
}
