import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'

/** Only allow same-site relative paths, so the callback can't redirect off-site. */
function safeNext(next: string | null): string {
    if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
        return '/dashboard'
    }
    return next
}

export async function GET(request: Request) {
    const requestUrl = new URL(request.url)
    const code = requestUrl.searchParams.get('code')
    const tokenHash = requestUrl.searchParams.get('token_hash')
    const type = requestUrl.searchParams.get('type')
    const next = safeNext(requestUrl.searchParams.get('next'))

    const supabase = await createClient()

    // PKCE flow (magic link / OAuth opened in the same browser)
    if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            return NextResponse.redirect(new URL(next, request.url))
        }
    }

    // OTP flow (email confirmation / magic link opened in another browser or the Android app)
    if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as EmailOtpType,
        })
        if (!error) {
            return NextResponse.redirect(new URL(next, request.url))
        }
    }

    return NextResponse.redirect(new URL('/auth/login?error=auth_callback_error', request.url))
}
