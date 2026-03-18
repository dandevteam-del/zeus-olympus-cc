import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as fs from 'fs';
import * as path from 'path';

const TEMPLATES_ROOT = process.env.TEMPLATES_ROOT || path.join(process.env.HOME || '/root', 'clawd/caller-outreach-templates');

const SYNC_TARGETS: Record<string, string> = {
  'email': 'systems/overnight-revenue-engine/branding/templates/emails',
  'digital-products/playbooks': 'systems/overnight-revenue-engine/digital-products',
  'digital-products/ebooks': 'systems/overnight-revenue-engine/branding/templates/ebooks',
  'digital-products/lead-magnets': 'systems/overnight-revenue-engine/digital-products',
  'digital-products/masterclasses': 'systems/overnight-revenue-engine/digital-products',
  'print-materials/flyers': 'systems/overnight-revenue-engine/branding/print-ready',
  'print-materials/brochures': 'systems/overnight-revenue-engine/branding/print-ready',
  'email/proposals': 'systems/overnight-revenue-engine/branding/templates/proposals',
  'email/reports': 'systems/overnight-revenue-engine/branding/templates/reports',
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { path: filePath, content } = body;

    if (!filePath || typeof content !== 'string') {
      return NextResponse.json({ error: 'path and content required' }, { status: 400 });
    }

    const size = Buffer.byteLength(content, 'utf-8');
    let dbSaved = false;
    let fsSaved = false;

    // 1. Save to database
    try {
      // filePath could be relative or absolute — normalize to relative for DB
      let relPath = filePath;
      if (path.isAbsolute(filePath)) {
        relPath = path.relative(path.resolve(TEMPLATES_ROOT), path.resolve(filePath));
      }

      const template = await prisma.template.findUnique({ where: { filePath: relPath } });
      if (template) {
        await prisma.template.update({
          where: { filePath: relPath },
          data: { content, size },
        });
        dbSaved = true;
      } else {
        // Try with the original path
        const templateAlt = await prisma.template.findUnique({ where: { filePath } });
        if (templateAlt) {
          await prisma.template.update({
            where: { filePath },
            data: { content, size },
          });
          dbSaved = true;
        }
      }
    } catch {
      // DB save failed, continue to filesystem
    }

    // 2. Save to filesystem (when filesystem is available)
    try {
      let resolved = filePath;
      if (!path.isAbsolute(filePath)) {
        resolved = path.join(TEMPLATES_ROOT, filePath);
      }
      resolved = path.resolve(resolved);

      // Security check
      if (resolved.startsWith(path.resolve(TEMPLATES_ROOT))) {
        const dir = path.dirname(resolved);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(resolved, content, 'utf-8');
        fsSaved = true;

        // Sync to overnight-revenue-engine targets
        const relativePath = path.relative(TEMPLATES_ROOT, resolved);
        const clawdRoot = path.join(process.env.HOME || '/root', 'clawd');
        for (const [prefix, target] of Object.entries(SYNC_TARGETS)) {
          if (relativePath.startsWith(prefix)) {
            const fileName = path.basename(resolved);
            const syncPath = path.join(clawdRoot, target, fileName);
            if (fs.existsSync(path.dirname(syncPath))) {
              try {
                fs.writeFileSync(syncPath, content, 'utf-8');
              } catch {
                // Sync failure is non-fatal
              }
            }
            break;
          }
        }
      }
    } catch {
      // Filesystem save failed — OK if DB save succeeded
    }

    if (!dbSaved && !fsSaved) {
      return NextResponse.json({ error: 'Failed to save to both DB and filesystem' }, { status: 500 });
    }

    return NextResponse.json({
      saved: true,
      path: filePath,
      size,
      timestamp: new Date().toISOString(),
      dbSaved,
      fsSaved,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
