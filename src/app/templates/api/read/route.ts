import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as fs from 'fs';
import * as path from 'path';

const TEMPLATES_ROOT = process.env.TEMPLATES_ROOT || path.join(process.env.HOME || '/root', 'clawd/caller-outreach-templates');

export async function GET(request: NextRequest) {
  const filePath = request.nextUrl.searchParams.get('path');

  if (!filePath) {
    return NextResponse.json({ error: 'path parameter required' }, { status: 400 });
  }

  try {
    // Primary: read from database
    const template = await prisma.template.findFirst({
      where: { OR: [{ filePath }, { id: filePath }] },
    });

    if (template) {
      return NextResponse.json({
        id: template.id,
        content: template.content,
        type: template.type,
        size: template.size,
        modified: template.updatedAt.toISOString(),
        active: template.active,
        source: 'db',
      });
    }
  } catch {
    // DB failed, fall through to filesystem
  }

  // Fallback: read from filesystem
  try {
    // Resolve path — could be relative (from DB listing) or absolute (legacy)
    let resolved = filePath;
    if (!path.isAbsolute(filePath)) {
      resolved = path.join(TEMPLATES_ROOT, filePath);
    }
    resolved = path.resolve(resolved);

    // Security check
    if (!resolved.startsWith(path.resolve(TEMPLATES_ROOT))) {
      return NextResponse.json({ error: 'Access denied: path outside templates directory' }, { status: 403 });
    }

    if (!fs.existsSync(resolved)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const ext = path.extname(resolved).toLowerCase();

    if (ext === '.pdf' || ext === '.png') {
      return NextResponse.json({
        content: `[Binary file: ${path.basename(resolved)}]`,
        type: ext.replace('.', ''),
        binary: true,
        source: 'filesystem',
      });
    }

    const content = fs.readFileSync(resolved, 'utf-8');
    return NextResponse.json({
      content,
      type: ext.replace('.', ''),
      size: Buffer.byteLength(content, 'utf-8'),
      modified: fs.statSync(resolved).mtime.toISOString(),
      active: false,
      source: 'filesystem',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
