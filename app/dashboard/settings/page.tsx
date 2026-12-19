import { getCurrentUser } from '@/lib/data/cached-queries'
import { AccountSettings } from '@/components/settings/account-settings'

export default async function SettingsPage() {
    const user = await getCurrentUser()

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">Manage your account, subscription and data</p>
            </div>
            <AccountSettings email={user?.email ?? null} />
        </div>
    )
}
