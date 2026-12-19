import Link from 'next/link'

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
            <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
                ← progress.now
            </Link>
            <h1 className="mt-4 text-3xl font-bold tracking-tight">{title}</h1>
            <div className="mt-6 space-y-4 text-sm leading-6 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
                {children}
            </div>
        </main>
    )
}
