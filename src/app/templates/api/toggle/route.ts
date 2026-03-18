import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, filePath, active } = body;

    if (typeof active !== 'boolean') {
      return NextResponse.json({ error: 'active (boolean) required' }, { status: 400 });
    }

    const where = id ? { id } : filePath ? { filePath } : null;
    if (!where) {
      return NextResponse.json({ error: 'id or filePath required' }, { status: 400 });
    }

    const template = await prisma.template.update({
      where,
      data: { active },
    });

    return NextResponse.json({
      success: true,
      id: template.id,
      name: template.name,
      active: template.active,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
