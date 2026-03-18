import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, category, subcategory, active } = body;

    if (typeof active !== 'boolean') {
      return NextResponse.json({ error: 'active (boolean) required' }, { status: 400 });
    }

    let where: any = {};
    if (ids?.length) {
      where = { id: { in: ids } };
    } else if (category) {
      where = { category };
      if (subcategory) where.subcategory = subcategory;
    } else {
      return NextResponse.json({ error: 'ids or category required' }, { status: 400 });
    }

    const result = await prisma.template.updateMany({ where, data: { active } });

    return NextResponse.json({
      success: true,
      count: result.count,
      active,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
