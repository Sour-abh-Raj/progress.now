import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/data/cached-queries'
import { getEntitlement } from '@/lib/billing/entitlement'

export async function GET() {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    const entitlement = await getEntitlement(user.id)
    return NextResponse.json({ entitlement }, { headers: { 'Cache-Control': 'no-store' } })
}
