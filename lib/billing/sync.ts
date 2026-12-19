import { createAdminClient } from '@/lib/supabase/admin'
import { acknowledgeSubscription, getSubscriptionV2 } from './google-play'
import { isKnownProductId } from './config'
import { normalizePlaySubscription, type NormalizedPlaySubscription } from './entitlement-core'

export class PurchaseOwnershipError extends Error {}

/**
 * Verify a purchase token with Google Play and store the result.
 *
 * - With userId (from /api/billing/verify): links the token to that user. A
 *   token already linked to another user is rejected.
 * - Without userId (from RTDN): only refreshes an existing row.
 */
export async function syncPlayPurchase(
    purchaseToken: string,
    userId?: string
): Promise<NormalizedPlaySubscription | null> {
    const admin = createAdminClient()

    const { data: existing } = await admin
        .from('subscriptions')
        .select('user_id')
        .eq('purchase_token', purchaseToken)
        .maybeSingle()

    if (existing && userId && existing.user_id !== userId) {
        throw new PurchaseOwnershipError('This purchase belongs to another account')
    }
    const ownerId = existing?.user_id ?? userId
    if (!ownerId) return null // RTDN for a token we have never seen; the app re-verifies on launch.

    const raw = await getSubscriptionV2(purchaseToken)
    const sub = normalizePlaySubscription(raw)

    if (!sub.productId || !isKnownProductId(sub.productId)) {
        throw new Error('Unknown subscription product')
    }

    if (!sub.acknowledged && sub.state === 'SUBSCRIPTION_STATE_ACTIVE') {
        await acknowledgeSubscription(sub.productId, purchaseToken)
        sub.acknowledged = true
    }

    const { error } = await admin.from('subscriptions').upsert(
        {
            user_id: ownerId,
            platform: 'google_play',
            product_id: sub.productId,
            base_plan_id: sub.basePlanId,
            purchase_token: purchaseToken,
            linked_purchase_token: sub.linkedPurchaseToken,
            state: sub.state,
            expires_at: sub.expiresAt,
            auto_renewing: sub.autoRenewing,
            acknowledged: sub.acknowledged,
            raw,
        },
        { onConflict: 'purchase_token' }
    )
    if (error) throw new Error(error.message)

    // An upgrade, downgrade or resubscribe replaces the old token: retire it.
    if (sub.linkedPurchaseToken) {
        await admin
            .from('subscriptions')
            .update({ state: 'SUBSCRIPTION_STATE_REPLACED' })
            .eq('purchase_token', sub.linkedPurchaseToken)
            .eq('user_id', ownerId)
    }

    return sub
}
