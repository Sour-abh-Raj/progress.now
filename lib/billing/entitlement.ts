import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { entitlementFromRows, FREE_ENTITLEMENT, type Entitlement, type SubscriptionRow } from './entitlement-core'

/** Current user's entitlement, read under RLS (users can only see their own rows). */
export const getEntitlement = cache(async (userId: string): Promise<Entitlement> => {
    const supabase = await createClient()
    const { data, error } = await supabase
        .from('subscriptions')
        .select('product_id,state,expires_at,auto_renewing')
        .eq('user_id', userId)

    if (error) {
        // Table missing (migration 004 not applied yet) or network error: treat as free.
        console.error('Error fetching subscriptions:', error.message)
        return FREE_ENTITLEMENT
    }
    return entitlementFromRows((data ?? []) as SubscriptionRow[])
})
