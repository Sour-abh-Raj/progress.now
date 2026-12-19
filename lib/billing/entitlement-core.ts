/**
 * Pure helpers for turning Google Play subscription data into an entitlement.
 * No I/O here so they can be unit tested.
 */

/** Google Play subscriptionsv2 states that still grant access. */
const ACCESS_STATES = new Set([
    'SUBSCRIPTION_STATE_ACTIVE',
    // Cancelled but not yet expired: the user keeps access until expiry.
    'SUBSCRIPTION_STATE_CANCELED',
    'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
])

export type SubscriptionRow = {
    product_id: string
    state: string
    expires_at: string | null
    auto_renewing: boolean
}

export type Entitlement = {
    isPro: boolean
    productId: string | null
    state: string | null
    expiresAt: string | null
    autoRenewing: boolean
}

export const FREE_ENTITLEMENT: Entitlement = {
    isPro: false,
    productId: null,
    state: null,
    expiresAt: null,
    autoRenewing: false,
}

export function rowGrantsAccess(row: SubscriptionRow, now: Date = new Date()): boolean {
    if (!ACCESS_STATES.has(row.state)) return false
    if (!row.expires_at) return false
    return new Date(row.expires_at).getTime() > now.getTime()
}

/** Pick the best row: any row granting access, latest expiry first. */
export function entitlementFromRows(rows: SubscriptionRow[], now: Date = new Date()): Entitlement {
    const active = rows
        .filter((r) => rowGrantsAccess(r, now))
        .sort((a, b) => new Date(b.expires_at!).getTime() - new Date(a.expires_at!).getTime())

    const best = active[0]
    if (!best) return FREE_ENTITLEMENT

    return {
        isPro: true,
        productId: best.product_id,
        state: best.state,
        expiresAt: best.expires_at,
        autoRenewing: best.auto_renewing,
    }
}

/** Minimal shape of a Google Play SubscriptionPurchaseV2 that we rely on. */
export type PlaySubscriptionV2 = {
    subscriptionState?: string
    acknowledgementState?: string
    linkedPurchaseToken?: string
    lineItems?: Array<{
        productId?: string
        expiryTime?: string
        autoRenewingPlan?: { autoRenewEnabled?: boolean }
        offerDetails?: { basePlanId?: string }
    }>
}

export type NormalizedPlaySubscription = {
    productId: string | null
    basePlanId: string | null
    state: string
    expiresAt: string | null
    autoRenewing: boolean
    acknowledged: boolean
    linkedPurchaseToken: string | null
}

export function normalizePlaySubscription(sub: PlaySubscriptionV2): NormalizedPlaySubscription {
    // A purchase can hold several line items; use the one that expires last.
    const items = [...(sub.lineItems ?? [])].sort(
        (a, b) => new Date(b.expiryTime ?? 0).getTime() - new Date(a.expiryTime ?? 0).getTime()
    )
    const item = items[0]

    return {
        productId: item?.productId ?? null,
        basePlanId: item?.offerDetails?.basePlanId ?? null,
        state: sub.subscriptionState ?? 'SUBSCRIPTION_STATE_UNSPECIFIED',
        expiresAt: item?.expiryTime ?? null,
        autoRenewing: Boolean(item?.autoRenewingPlan?.autoRenewEnabled),
        acknowledged: sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
        linkedPurchaseToken: sub.linkedPurchaseToken ?? null,
    }
}
