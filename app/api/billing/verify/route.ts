import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/data/cached-queries'
import { syncPlayPurchase, PurchaseOwnershipError } from '@/lib/billing/sync'
import { getEntitlement } from '@/lib/billing/entitlement'

/**
 * Called by the app after a Google Play purchase (or on launch for each
 * purchase returned by listPurchases). Verifies the token with Google,
 * acknowledges it, and links it to the signed-in user.
 */
export async function POST(request: Request) {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    let purchaseToken: unknown
    try {
        ;({ purchaseToken } = await request.json())
    } catch {
        return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
    }
    if (typeof purchaseToken !== 'string' || purchaseToken.length < 10 || purchaseToken.length > 4096) {
        return NextResponse.json({ error: 'Invalid purchase token' }, { status: 400 })
    }

    try {
        await syncPlayPurchase(purchaseToken, user.id)
    } catch (err) {
        if (err instanceof PurchaseOwnershipError) {
            return NextResponse.json({ error: err.message }, { status: 409 })
        }
        console.error('Purchase verification failed:', err)
        return NextResponse.json({ error: 'Verification failed' }, { status: 502 })
    }

    const entitlement = await getEntitlement(user.id)
    return NextResponse.json({ entitlement })
}
