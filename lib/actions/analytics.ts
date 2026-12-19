'use server'

import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/data/cached-queries'
import { getEntitlement } from '@/lib/billing/entitlement'
import { ANALYTICS_DAYS, type ActivityEntry } from '@/lib/analytics/aggregate'


/** Activity for the last 12 weeks. Pro only: the gate is enforced here, not just in the UI. */
export async function getAnalyticsActivity(): Promise<ActivityEntry[]> {
    const user = await getCurrentUser()
    if (!user) throw new Error('Not authenticated')

    const entitlement = await getEntitlement(user.id)
    if (!entitlement.isPro) throw new Error('PRO_REQUIRED')

    const since = new Date()
    since.setDate(since.getDate() - ANALYTICS_DAYS)

    const supabase = await createClient()
    const { data, error } = await supabase
        .from('activity_log')
        .select('activity_type,xp_earned,created_at')
        .eq('user_id', user.id)
        .gte('created_at', since.toISOString())
        .order('created_at', { ascending: true })

    if (error) throw new Error(error.message)
    return (data ?? []) as ActivityEntry[]
}
