'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Check, Sparkles, RotateCcw, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useEntitlement, ENTITLEMENT_QUERY_KEY } from '@/lib/hooks/use-entitlement'
import {
    getPlayBillingService,
    formatPrice,
    purchaseSubscription,
    restorePurchases,
    type ItemDetails,
} from '@/lib/billing/digital-goods'
import { SUBSCRIPTION_PLANS, PRO_FEATURES, manageSubscriptionUrl } from '@/lib/billing/config'

export default function UpgradePage() {
    const queryClient = useQueryClient()
    const { data: entitlement, isLoading: entitlementLoading } = useEntitlement()
    const [billingAvailable, setBillingAvailable] = useState<boolean | null>(null)
    const [details, setDetails] = useState<Record<string, ItemDetails>>({})
    const [busy, setBusy] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        ;(async () => {
            const service = await getPlayBillingService()
            if (cancelled) return
            setBillingAvailable(Boolean(service))
            if (!service) return
            try {
                const items = await service.getDetails(SUBSCRIPTION_PLANS.map((p) => p.productId))
                if (!cancelled) setDetails(Object.fromEntries(items.map((i) => [i.itemId, i])))
            } catch {
                // Products not configured in Play Console yet; plans show without prices.
            }
        })()
        return () => {
            cancelled = true
        }
    }, [])

    const refresh = () => queryClient.invalidateQueries({ queryKey: ENTITLEMENT_QUERY_KEY })

    const handleBuy = async (productId: string) => {
        setBusy(productId)
        const result = await purchaseSubscription(productId)
        setBusy(null)
        if (result === 'success') {
            toast.success('Welcome to Pro!')
            refresh()
        } else if (result === 'failed') {
            toast.error('The purchase could not be completed. You have not been charged twice; try Restore purchases.')
        } else if (result === 'unavailable') {
            toast.error('Purchases are available in the Android app from Google Play.')
        }
    }

    const handleRestore = async () => {
        setBusy('restore')
        try {
            const n = await restorePurchases()
            toast[n > 0 ? 'success' : 'info'](n > 0 ? 'Purchases restored' : 'No purchases found on this Google account')
            refresh()
        } finally {
            setBusy(null)
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                    <Sparkles className="h-7 w-7 text-amber-500" /> Progress Now Pro
                </h1>
                <p className="text-muted-foreground">Everything in the free plan, plus deeper insight into your progress.</p>
            </div>

            {entitlementLoading ? (
                <Skeleton className="h-24 w-full" />
            ) : entitlement?.isPro ? (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            You&apos;re on Pro <Badge>Active</Badge>
                        </CardTitle>
                        <CardDescription>
                            {entitlement.autoRenewing ? 'Renews' : 'Access until'}{' '}
                            {entitlement.expiresAt ? new Date(entitlement.expiresAt).toLocaleDateString() : ''}
                        </CardDescription>
                    </CardHeader>
                    <CardFooter>
                        <Button variant="outline" asChild>
                            <a href={manageSubscriptionUrl(entitlement.productId)} target="_blank" rel="noopener noreferrer">
                                Manage in Google Play <ExternalLink className="ml-2 h-4 w-4" />
                            </a>
                        </Button>
                    </CardFooter>
                </Card>
            ) : null}

            <Card>
                <CardHeader>
                    <CardTitle>What Pro includes</CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-2">
                        {PRO_FEATURES.map((f) => (
                            <li key={f} className="flex items-start gap-2 text-sm">
                                <Check className="mt-0.5 h-4 w-4 text-emerald-500" /> {f}
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>

            {!entitlement?.isPro && (
                <div className="grid gap-4 sm:grid-cols-2">
                    {SUBSCRIPTION_PLANS.map((plan) => {
                        const item = details[plan.productId]
                        return (
                            <Card key={plan.productId}>
                                <CardHeader>
                                    <CardTitle>{item?.title || plan.label}</CardTitle>
                                    <CardDescription>
                                        {item ? `${formatPrice(item.price)} per ${plan.period}` : `Billed every ${plan.period}`}
                                        {item?.freeTrialPeriod ? ' · free trial available' : ''}
                                    </CardDescription>
                                </CardHeader>
                                <CardFooter>
                                    <Button
                                        className="w-full"
                                        disabled={!billingAvailable || busy !== null}
                                        onClick={() => handleBuy(plan.productId)}
                                    >
                                        {busy === plan.productId ? 'Opening Google Play…' : 'Subscribe'}
                                    </Button>
                                </CardFooter>
                            </Card>
                        )
                    })}
                </div>
            )}

            {billingAvailable === false && !entitlement?.isPro && (
                <p className="text-sm text-muted-foreground">
                    Subscriptions are sold through Google Play in the Progress Now Android app. Once you subscribe
                    there, Pro also unlocks here on the web when you sign in with the same account.
                </p>
            )}

            {billingAvailable && (
                <Button variant="ghost" onClick={handleRestore} disabled={busy !== null}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    {busy === 'restore' ? 'Restoring…' : 'Restore purchases'}
                </Button>
            )}

            <p className="text-xs text-muted-foreground">
                Subscriptions renew automatically until cancelled. You can cancel any time in Google Play; you keep Pro
                until the end of the period you paid for.
            </p>
        </div>
    )
}
