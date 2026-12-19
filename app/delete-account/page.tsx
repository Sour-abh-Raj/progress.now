import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/legal/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = { title: `Delete your account - ${LEGAL.appName}` }

/** Public page for Google Play's "Delete account URL" requirement. */
export default function DeleteAccountPage() {
    return (
        <LegalPage title={`Delete your ${LEGAL.appName} account`}>
            <h2>Delete it yourself (immediate)</h2>
            <ul>
                <li><Link className="text-primary underline" href="/auth/login">Sign in</Link> in the app or on the web.</li>
                <li>Open <strong>Settings</strong> and choose <strong>Delete account</strong>.</li>
                <li>Type DELETE to confirm.</li>
            </ul>

            <h2>Or ask us</h2>
            <p>Email <a className="text-primary underline" href={`mailto:${LEGAL.supportEmail}?subject=Delete%20my%20account`}>{LEGAL.supportEmail}</a> from the address you signed up with, and we will delete the account within 30 days.</p>

            <h2>What gets deleted</h2>
            <p>Your sign-in details, tasks, projects, research ideas, progress stats, activity history and subscription records are all deleted permanently. Nothing is kept except backups held by our database provider, which expire on their normal schedule.</p>

            <h2>Subscriptions</h2>
            <p>Deleting your account does not cancel a Google Play subscription. Cancel it in the Google Play Store under Payments &amp; subscriptions.</p>
        </LegalPage>
    )
}
