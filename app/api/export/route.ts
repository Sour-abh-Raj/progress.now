import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/data/cached-queries'
import { bundleToCsv, type ExportBundle } from '@/lib/export/serialize'

const TABLES = ['todos', 'projects', 'research_ideas', 'gamification_stats', 'activity_log'] as const

/** Download all of the signed-in user's data as JSON or CSV. Reads under RLS. */
export async function GET(request: Request) {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

    const format = new URL(request.url).searchParams.get('format') === 'csv' ? 'csv' : 'json'
    const supabase = await createClient()

    const results = await Promise.all(
        TABLES.map((t) => supabase.from(t).select('*').eq('user_id', user.id))
    )
    const bundle: ExportBundle = {}
    for (const [i, t] of TABLES.entries()) {
        if (results[i].error) {
            return NextResponse.json({ error: `Could not read ${t}` }, { status: 500 })
        }
        bundle[t] = (results[i].data ?? []) as Record<string, unknown>[]
    }

    const stamp = new Date().toISOString().slice(0, 10)
    const headers = {
        'Cache-Control': 'no-store',
        'Content-Disposition': `attachment; filename="progress-now-export-${stamp}.${format}"`,
    }

    if (format === 'csv') {
        return new NextResponse(bundleToCsv(bundle), {
            headers: { ...headers, 'Content-Type': 'text/csv; charset=utf-8' },
        })
    }
    const payload = { exported_at: new Date().toISOString(), user: { id: user.id, email: user.email }, ...bundle }
    return new NextResponse(JSON.stringify(payload, null, 2), {
        headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
    })
}
