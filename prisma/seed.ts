import bcrypt from 'bcrypt'
import { PrismaClient, ObjectiveTag, RoiClass, Role, StrategicTag } from '@prisma/client'

const prisma = new PrismaClient()

function must(name: string) {
  const v = process.env[name]
  if (!v) throw new Error(`Missing env ${name}`)
  return v
}

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase().trim()
  const password = process.env.ADMIN_PASSWORD ?? 'admin123!'

  const passwordHash = await bcrypt.hash(password, 10)

  const admin = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: Role.ADMIN },
    create: { email, passwordHash, role: Role.ADMIN }
  })

  // Seed canonical agents ("Summons")
  const agentNames = [
    'Research',
    'Build',
    'Critique',
    'Automate',
    'Audit',
    'Growth'
  ]

  for (const name of agentNames) {
    await prisma.agent.upsert({
      where: { name },
      update: {},
      create: { name, description: `System agent: ${name}` }
    })
  }

  // Seed a root mission (Epic)
  await prisma.card.upsert({
    where: { id: 'primary-objective-100m-90d' },
    update: {},
    create: {
      id: 'primary-objective-100m-90d',
      title: 'PRIMARY OBJECTIVE: $100M in < 90 days',
      description: 'North star. Everything must generate revenue, unlock leverage, or increase velocity.',
      status: 'UNLOCKED',
      ownerType: 'HUMAN',
      ownerUserId: admin.id,
      objectiveTag: ObjectiveTag.D10M_TO_100M,
      roiClass: RoiClass.INFRASTRUCTURE,
      strategicTags: [StrategicTag.REVENUE, StrategicTag.SPEED],
      acceptanceCriteria: {
        rules: [
          'Discard Rule enforced',
          'Suggestion Engine proposes next missions',
          'Metrics + weekly rollups operational'
        ]
      },
      xpValue: 500
    }
  })

  console.log(`Seeded admin: ${email}`)
  console.log('Seeded Execution OS: agents + primary mission')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
