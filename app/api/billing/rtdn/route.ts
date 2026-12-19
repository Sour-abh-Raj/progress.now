import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { syncPlayPurchase } from '@/lib/billing/sync'
import { ANDROID_PACKAGE_NAME } from '@/lib/billing/config'

/**
 * Google Play Real-time Developer Notifications, delivered by a Cloud Pub/Sub
 * push subscription to:
 *   https://<your-domain>/api/billing/rtdn?token=<RTDN_PUSH_TOKEN>
 * The token is a long random secret you choose and store in Vercel as
 * RTDN_PUSH_TOKEN. Each notification makes us re-read the subscription from
 * Google, so the payload itself is never trusted.
 */
function tokenMatches(given: string | null): boolean {
    const expected = process.env.RTDN_PUSH_TOKEN
    if (!expected || !given) return false
    const a = Buffer.from(given)
    const b = Buffer.from(expected)
    return a.length === b.length && timingSafeEqual(a, b)
}

type PubSubPush = { message?: { data?: string } }
type DeveloperNotification = {
    packageName?: string
    subscriptionNotification?: { purchaseToken?: string; subscriptionId?: string; notificationType?: number }
    testNotification?: unknown
}

export async function POST(request: Request) {
    const url = new URL(request.url)
    if (!tokenMatches(url.searchParams.get('token'))) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let notification: DeveloperNotification
    try {
        const body = (await request.json()) as PubSubPush
        const data = body.message?.data
        if (!data) return NextResponse.json({ ok: true })
        notification = JSON.parse(Buffer.from(data, 'base64').toString('utf8'))
    } catch {
        // Ack malformed messages so Pub/Sub doesn't retry forever.
        return NextResponse.json({ ok: true })
    }

    if (notification.testNotification || notification.packageName !== ANDROID_PACKAGE_NAME) {
        return NextResponse.json({ ok: true })
    }

    const token = notification.subscriptionNotification?.purchaseToken
    if (token) {
        try {
            await syncPlayPurchase(token)
        } catch (err) {
            console.error('RTDN sync failed:', err)
            // Non-2xx makes Pub/Sub retry later.
            return NextResponse.json({ error: 'Sync failed' }, { status: 500 })
        }
    }
    return NextResponse.json({ ok: true })
}
