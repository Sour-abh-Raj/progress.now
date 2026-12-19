/**
 * Google Play subscription configuration.
 *
 * The product IDs below are PLACEHOLDERS. Create subscriptions with exactly
 * these IDs in Play Console (Monetize > Products > Subscriptions), each with
 * one auto-renewing base plan, or change the IDs here to match what you create.
 * Product IDs cannot be reused once created in Play Console.
 */
export const PLAY_BILLING_METHOD = 'https://play.google.com/billing'

export const SUBSCRIPTION_PLANS = [
    {
        productId: 'progress_now_pro_monthly',
        label: 'Pro Monthly',
        period: 'month',
    },
    {
        productId: 'progress_now_pro_yearly',
        label: 'Pro Yearly',
        period: 'year',
    },
] as const

export type SubscriptionProductId = (typeof SUBSCRIPTION_PLANS)[number]['productId']

export const SUBSCRIPTION_PRODUCT_IDS: readonly string[] = SUBSCRIPTION_PLANS.map((p) => p.productId)

export function isKnownProductId(id: string): id is SubscriptionProductId {
    return SUBSCRIPTION_PRODUCT_IDS.includes(id)
}

/** Android application ID. Must match android/app/build.gradle and Play Console. */
export const ANDROID_PACKAGE_NAME =
    process.env.NEXT_PUBLIC_ANDROID_PACKAGE_NAME || 'com.sourabhraj.progressnow'

/** Google Play's own page where a user manages or cancels a subscription. */
export function manageSubscriptionUrl(productId?: string | null): string {
    const params = new URLSearchParams({ package: ANDROID_PACKAGE_NAME })
    if (productId) params.set('sku', productId)
    return `https://play.google.com/store/account/subscriptions?${params.toString()}`
}

/** What Pro unlocks. Kept in one place so the paywall copy and the gates agree. */
export const PRO_FEATURES = [
    'Analytics: XP and task trends over time',
    'Productivity heatmap for the last 12 weeks',
    'Weekly breakdown of tasks, projects and ideas',
] as const
