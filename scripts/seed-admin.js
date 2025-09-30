const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@arrivalhaul.com'
  const name = process.env.ADMIN_NAME || 'Admin'
  const password = process.env.ADMIN_PASSWORD || 'Abc123pqr'

  const hashed = await bcrypt.hash(password, 10)

  const admin = await prisma.dataAnnotater.upsert({
    where: { email },
    update: {
      name,
      password: hashed,
      isAdmin: true,
      updatedAt: new Date()
    },
    create: {
      name,
      email,
      password: hashed,
      isAdmin: true
    },
    select: { id: true, name: true, email: true, isAdmin: true }
  })

  console.log('Seeded admin user:', admin)
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })


