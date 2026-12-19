'use client'

import { PLAY_BILLING_METHOD } from './config'

/**
 * Browser side of Google Play Billing inside the Android app (Trusted Web
 * Activity). Uses the Digital Goods API for prices and existing purchases and
 * the Payment Request API to buy. Both exist only when the site runs inside
 * the Play-installed Android app (Chrome 101+), so everything here degrades to
 * "not available" on the regular web.
 */

export type ItemDetails = {
    itemId: string
    title: string
    description?: string
    price: { currency: string; value: string }
    subscriptionPeriod?: string
    freeTrialPeriod?: string
}

type PurchaseDetails = { itemId: string; purchaseToken: string }

type DigitalGoodsService = {
    getDetails(itemIds: string[]): Promise<ItemDetails[]>
    listPurchases(): Promise<PurchaseDetails[]>
}

declare global {
    interface Window {
        getDigitalGoodsService?: (paymentMethod: string) => Promise<DigitalGoodsService>
    }
}

let servicePromise: Promise<DigitalGoodsService | null> | null = null

export function getPlayBillingService(): Promise<DigitalGoodsService | null> {
    if (typeof window === 'undefined' || !('getDigitalGoodsService' in window)) {
        return Promise.resolve(null)
    }
    if (!servicePromise) {
        servicePromise = window.getDigitalGoodsService!(PLAY_BILLING_METHOD).catch(() => null)
    }
    return servicePromise
}

export function formatPrice(price: ItemDetails['price']): string {
    try {
        return new Intl.NumberFormat(undefined, { style: 'currency', currency: price.currency }).format(
            Number(price.value)
        )
    } catch {
        return `${price.value} ${price.currency}`
    }
}

async function verifyOnServer(purchaseToken: string): Promise<boolean> {
    const res = await fetch('/api/billing/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purchaseToken }),
    })
    return res.ok
}

export type PurchaseResult = 'success' | 'cancelled' | 'failed' | 'unavailable'

/** Show Google Play's purchase sheet for a subscription product. */
export async function purchaseSubscription(productId: string): Promise<PurchaseResult> {
    const service = await getPlayBillingService()
    if (!service || typeof PaymentRequest === 'undefined') return 'unavailable'

    const request = new PaymentRequest(
        [{ supportedMethods: PLAY_BILLING_METHOD, data: { sku: productId } }],
        // Required by the API but ignored: Google Play charges the Play Console price.
        { total: { label: 'Total', amount: { currency: 'USD', value: '0' } } }
    )

    let response: PaymentResponse
    try {
        response = await request.show()
    } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
        return 'failed'
    }

    const { purchaseToken } = response.details as { purchaseToken?: string }
    const ok = purchaseToken ? await verifyOnServer(purchaseToken) : false
    await response.complete(ok ? 'success' : 'fail')
    return ok ? 'success' : 'failed'
}

/** Re-verify purchases the Play account already owns (new device, reinstall, missed callback). */
export async function restorePurchases(): Promise<number> {
    const service = await getPlayBillingService()
    if (!service) return 0
    const purchases = await service.listPurchases()
    let restored = 0
    for (const p of purchases) {
        if (await verifyOnServer(p.purchaseToken)) restored++
    }
    return restored
}
