import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as fs from 'fs';
import * as path from 'path';

const TEMPLATES_ROOT = process.env.TEMPLATES_ROOT || path.join(process.env.HOME || '/root', 'clawd/caller-outreach-templates');
const EDITABLE_EXTENSIONS = new Set(['.html', '.md', '.json', '.js', '.txt', '.css']);
const VIEWABLE_EXTENSIONS = new Set(['.html', '.md', '.json', '.js', '.txt', '.css', '.pdf', '.png']);

function getFileType(name: string): string {
  const ext = path.extname(name).toLowerCase().replace('.', '');
  return ext || 'txt';
}

/** Filesystem fallback — used when DB has no templates */
function walkDir(dir: string, basePath: string = ''): any[] {
  const results: any[] = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.join(basePath, entry.name);

    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      results.push(...walkDir(fullPath, relPath));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!VIEWABLE_EXTENSIONS.has(ext)) continue;
      if (entry.name === 'MANIFEST.json') continue;

      const parts = relPath.split(path.sep);
      const category = parts[0] || 'uncategorized';
      const stat = fs.statSync(fullPath);
      results.push({
        name: entry.name,
        path: relPath,
        relativePath: relPath,
        category,
        subcategory: parts.length > 2 ? parts[1] : 'general',
        type: getFileType(entry.name),
        size: stat.size,
        modified: stat.mtime.toISOString(),
        editable: EDITABLE_EXTENSIONS.has(ext),
        active: false,
      });
    }
  }
  return results;
}

export async function GET(request: NextRequest) {
  try {
    const activeOnly = request.nextUrl.searchParams.get('active') === 'true';

    // Primary: query from database
    const where = activeOnly ? { active: true } : {};
    const templates = await prisma.template.findMany({
      where,
      select: {
        id: true,
        name: true,
        filePath: true,
        category: true,
        subcategory: true,
        type: true,
        size: true,
        active: true,
        updatedAt: true,
      },
      orderBy: [{ category: 'asc' }, { subcategory: 'asc' }, { name: 'asc' }],
    });

    if (templates.length > 0) {
      const files = templates.map(t => ({
        id: t.id,
        name: t.name,
        path: t.filePath,
        relativePath: t.filePath,
        category: t.category,
        subcategory: t.subcategory,
        type: t.type,
        size: t.size,
        modified: t.updatedAt.toISOString(),
        active: t.active,
        editable: ['html', 'md', 'json', 'js', 'txt', 'css'].includes(t.type),
      }));
      return NextResponse.json({ files, count: files.length, source: 'db' });
    }

    // Fallback: read from filesystem if DB is empty
    const files = walkDir(TEMPLATES_ROOT);
    return NextResponse.json({ files, root: TEMPLATES_ROOT, count: files.length, source: 'filesystem' });
  } catch (err: any) {
    // If DB fails, try filesystem
    try {
      const files = walkDir(TEMPLATES_ROOT);
      return NextResponse.json({ files, root: TEMPLATES_ROOT, count: files.length, source: 'filesystem-fallback' });
    } catch {
      return NextResponse.json({ error: err.message, files: [] }, { status: 500 });
    }
  }
}
