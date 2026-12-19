import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = { title: `Terms of Use - ${LEGAL.appName}` }

export default function TermsPage() {
    return (
        <LegalPage title="Terms of Use">
            <p>Effective {LEGAL.effectiveDate}. By using {LEGAL.appName} you agree to these terms.</p>

            <h2>Your account</h2>
            <p>Keep your sign-in details safe. You are responsible for what happens under your account. You own the content you add, and you can export or delete it at any time.</p>

            <h2>Pro subscription</h2>
            <ul>
                <li>Pro is sold as an auto-renewing subscription through Google Play, at the price shown in Google Play before you buy.</li>
                <li>It renews at the end of each period until you cancel. Cancel any time in Google Play under Payments &amp; subscriptions; you keep Pro until the end of the period you paid for.</li>
                <li>Refunds follow Google Play&apos;s refund policies.</li>
                <li>Pro also unlocks on the web when you sign in with the same account.</li>
            </ul>

            <h2>Acceptable use</h2>
            <p>Don&apos;t misuse the service, try to access other people&apos;s data, or interfere with its operation.</p>

            <h2>The service</h2>
            <p>We work to keep {LEGAL.appName} available and your data safe, but the service is provided &quot;as is&quot;. We may change features over time and will give notice of significant changes to paid features.</p>

            <h2>Contact</h2>
            <p><a className="text-primary underline" href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a></p>
        </LegalPage>
    )
}
