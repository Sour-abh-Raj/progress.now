'use client'

import { useQuery } from '@tanstack/react-query'
import type { Entitlement } from '@/lib/billing/entitlement-core'

export const ENTITLEMENT_QUERY_KEY = ['entitlement'] as const

async function fetchEntitlement(): Promise<Entitlement> {
    const res = await fetch('/api/billing/status', { cache: 'no-store' })
    if (!res.ok) throw new Error('Failed to load subscription status')
    const json = (await res.json()) as { entitlement: Entitlement }
    return json.entitlement
}

export function useEntitlement() {
    return useQuery({
        queryKey: ENTITLEMENT_QUERY_KEY,
        queryFn: fetchEntitlement,
        staleTime: 60 * 1000,
    })
}
