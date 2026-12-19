import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = { title: `Privacy Policy - ${LEGAL.appName}` }

export default function PrivacyPage() {
    return (
        <LegalPage title="Privacy Policy">
            <p>Effective {LEGAL.effectiveDate}. This policy explains what {LEGAL.appName} (&quot;we&quot;) collects when you use the web app or the Android app, and what we do with it.</p>

            <h2>What we collect</h2>
            <ul>
                <li><strong>Account details:</strong> your email address and a password (stored only as a secure hash by our authentication provider).</li>
                <li><strong>Content you create:</strong> tasks, projects, research ideas, notes and tags.</li>
                <li><strong>Progress data:</strong> XP, level, streaks and a log of completed activities used to show your stats.</li>
                <li><strong>Subscription records:</strong> if you subscribe through Google Play, we store the purchase token, plan, status and renewal date that Google Play gives us. We never receive your card or bank details; Google handles payment.</li>
                <li><strong>Technical data:</strong> session cookies needed to keep you signed in, and standard server logs (such as IP address and time of request) kept by our hosting providers for security.</li>
            </ul>

            <h2>How we use it</h2>
            <ul>
                <li>To provide the app: store your content, sync it across your devices and calculate your progress.</li>
                <li>To check and manage your subscription.</li>
                <li>To keep the service secure and fix problems.</li>
            </ul>
            <p>We do not sell your data, show ads, or use third-party advertising or tracking SDKs.</p>

            <h2>Who processes it</h2>
            <ul>
                <li>Supabase: database and sign-in.</li>
                <li>Vercel: web hosting.</li>
                <li>Google Play: payments and subscription management, under Google&apos;s own privacy policy.</li>
            </ul>
            <p>Data is encrypted in transit (HTTPS). Each account can only read its own data, enforced in the database.</p>

            <h2>Your choices</h2>
            <ul>
                <li><strong>Export:</strong> download all your data as JSON or CSV from Settings.</li>
                <li><strong>Delete:</strong> delete your account and all its data from Settings, or follow the steps on the <a className="text-primary underline" href="/delete-account">account deletion page</a>. Deletion is permanent and happens immediately; backups held by our database provider expire on their normal schedule.</li>
            </ul>

            <h2>Children</h2>
            <p>{LEGAL.appName} is not directed at children under 13, and we do not knowingly collect their data.</p>

            <h2>Changes and contact</h2>
            <p>We will post any changes on this page with a new effective date. Questions: <a className="text-primary underline" href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>.</p>
        </LegalPage>
    )
}
