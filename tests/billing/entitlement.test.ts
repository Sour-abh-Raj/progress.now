import { describe, it, expect } from 'vitest'
import { entitlementFromRows, normalizePlaySubscription, rowGrantsAccess } from '@/lib/billing/entitlement-core'
import { isKnownProductId, manageSubscriptionUrl } from '@/lib/billing/config'

const now = new Date('2026-12-19T12:00:00Z')
const future = '2027-01-19T12:00:00Z'
const past = '2026-12-01T12:00:00Z'

describe('entitlement', () => {
    it('active, unexpired subscription grants Pro', () => {
        const e = entitlementFromRows(
            [{ product_id: 'progress_now_pro_monthly', state: 'SUBSCRIPTION_STATE_ACTIVE', expires_at: future, auto_renewing: true }],
            now
        )
        expect(e.isPro).toBe(true)
        expect(e.productId).toBe('progress_now_pro_monthly')
    })

    it('cancelled subscription keeps access until expiry', () => {
        expect(rowGrantsAccess({ product_id: 'x', state: 'SUBSCRIPTION_STATE_CANCELED', expires_at: future, auto_renewing: false }, now)).toBe(true)
        expect(rowGrantsAccess({ product_id: 'x', state: 'SUBSCRIPTION_STATE_CANCELED', expires_at: past, auto_renewing: false }, now)).toBe(false)
    })

    it('on hold, expired, pending and replaced states never grant access', () => {
        for (const state of ['SUBSCRIPTION_STATE_ON_HOLD', 'SUBSCRIPTION_STATE_EXPIRED', 'SUBSCRIPTION_STATE_PENDING', 'SUBSCRIPTION_STATE_REPLACED']) {
            expect(rowGrantsAccess({ product_id: 'x', state, expires_at: future, auto_renewing: true }, now)).toBe(false)
        }
    })

    it('picks the latest-expiring active row', () => {
        const e = entitlementFromRows(
            [
                { product_id: 'progress_now_pro_monthly', state: 'SUBSCRIPTION_STATE_ACTIVE', expires_at: '2027-01-01T00:00:00Z', auto_renewing: true },
                { product_id: 'progress_now_pro_yearly', state: 'SUBSCRIPTION_STATE_ACTIVE', expires_at: '2027-12-01T00:00:00Z', auto_renewing: true },
            ],
            now
        )
        expect(e.productId).toBe('progress_now_pro_yearly')
    })

    it('no rows means free', () => {
        expect(entitlementFromRows([], now).isPro).toBe(false)
    })

    it('normalizes a Google Play subscriptionsv2 response', () => {
        const n = normalizePlaySubscription({
            subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
            acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
            linkedPurchaseToken: 'old-token',
            lineItems: [
                { productId: 'progress_now_pro_yearly', expiryTime: future, autoRenewingPlan: { autoRenewEnabled: true }, offerDetails: { basePlanId: 'yearly' } },
            ],
        })
        expect(n).toEqual({
            productId: 'progress_now_pro_yearly',
            basePlanId: 'yearly',
            state: 'SUBSCRIPTION_STATE_ACTIVE',
            expiresAt: future,
            autoRenewing: true,
            acknowledged: false,
            linkedPurchaseToken: 'old-token',
        })
    })

    it('only accepts configured product IDs', () => {
        expect(isKnownProductId('progress_now_pro_monthly')).toBe(true)
        expect(isKnownProductId('something_else')).toBe(false)
    })

    it('builds the Google Play manage link', () => {
        expect(manageSubscriptionUrl('progress_now_pro_monthly')).toBe(
            'https://play.google.com/store/account/subscriptions?package=com.sourabhraj.progressnow&sku=progress_now_pro_monthly'
        )
    })
})
