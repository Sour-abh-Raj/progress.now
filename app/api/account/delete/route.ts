import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/data/cached-queries'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/**
 * Permanently delete the signed-in user's account. Every table references
 * auth.users with ON DELETE CASCADE, so deleting the auth user removes all of
 * their data. Google Play requires apps with sign-up to offer this in the app.
 * Note: this does not cancel a Google Play subscription; the user cancels that
 * in Google Play (the Settings page links there).
 */
export async function POST(request: Request) {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    let confirm: unknown
    try {
        ;({ confirm } = await request.json())
    } catch {
        return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
    }
    if (confirm !== 'DELETE') {
        return NextResponse.json({ error: 'Type DELETE to confirm' }, { status: 400 })
    }

    try {
        const admin = createAdminClient()
        const { error } = await admin.auth.admin.deleteUser(user.id)
        if (error) throw error
    } catch (err) {
        console.error('Account deletion failed:', err)
        return NextResponse.json({ error: 'Could not delete account' }, { status: 500 })
    }

    const supabase = await createClient()
    await supabase.auth.signOut()
    return NextResponse.json({ ok: true })
}
