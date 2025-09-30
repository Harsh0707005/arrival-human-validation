import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 })
  }

  // Count products validated per annotater using validatedBy foreign key
  const grouped = await prisma.product.groupBy({
    by: ['validatedBy'],
    _count: { _all: true },
    where: { validatedBy: { not: null } }
  })

  const ids = grouped.map(g => g.validatedBy as number)
  const annotaters = await prisma.dataAnnotater.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, email: true }
  })
  const idToAnnotater = new Map(annotaters.map(a => [a.id, a]))

  const stats = grouped.map(g => ({
    annotaterId: g.validatedBy as number,
    name: idToAnnotater.get(g.validatedBy as number)?.name || 'Unknown',
    email: idToAnnotater.get(g.validatedBy as number)?.email || '-',
    totalValidated: g._count._all
  }))

  return NextResponse.json({ success: true, stats })
}


