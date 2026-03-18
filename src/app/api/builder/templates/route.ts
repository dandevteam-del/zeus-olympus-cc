import { NextResponse } from 'next/server'
import { TEMPLATES } from '@/lib/builder/templates'

export function GET() {
  const templates = TEMPLATES.map(t => ({
    id: t.id,
    name: t.name,
    description: t.description,
    icon: t.icon,
    category: t.category,
  }))
  return NextResponse.json(templates)
}
