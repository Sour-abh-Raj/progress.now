'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Download, ExternalLink, Sparkles, Trash2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import { useEntitlement } from '@/lib/hooks/use-entitlement'
import { manageSubscriptionUrl } from '@/lib/billing/config'

export function AccountSettings({ email }: { email: string | null }) {
    const router = useRouter()
    const queryClient = useQueryClient()
    const { data: entitlement } = useEntitlement()
    const [confirmText, setConfirmText] = useState('')
    const [deleting, setDeleting] = useState(false)

    const handleDelete = async () => {
        setDeleting(true)
        const res = await fetch('/api/account/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirm: confirmText }),
        })
        setDeleting(false)
        if (!res.ok) {
            toast.error('Could not delete your account. Please try again.')
            return
        }
        queryClient.clear()
        toast.success('Your account and data have been deleted')
        router.push('/auth/login')
        router.refresh()
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        Subscription {entitlement?.isPro ? <Badge>Pro</Badge> : <Badge variant="secondary">Free</Badge>}
                    </CardTitle>
                    <CardDescription>
                        {entitlement?.isPro
                            ? `${entitlement.autoRenewing ? 'Renews' : 'Ends'} on ${
                                  entitlement.expiresAt ? new Date(entitlement.expiresAt).toLocaleDateString() : '—'
                              }`
                            : 'Upgrade to unlock analytics and the productivity heatmap'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    {entitlement?.isPro ? (
                        <Button variant="outline" asChild>
                            <a href={manageSubscriptionUrl(entitlement.productId)} target="_blank" rel="noopener noreferrer">
                                Manage in Google Play <ExternalLink className="ml-2 h-4 w-4" />
                            </a>
                        </Button>
                    ) : (
                        <Button asChild>
                            <Link href="/dashboard/upgrade">
                                <Sparkles className="mr-2 h-4 w-4" /> See Pro plans
                            </Link>
                        </Button>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Export Data</CardTitle>
                    <CardDescription>Download all your data in JSON or CSV format</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-4">
                    <Button variant="outline" asChild>
                        <a href="/api/export?format=json" download>
                            <Download className="mr-2 h-4 w-4" /> Export as JSON
                        </a>
                    </Button>
                    <Button variant="outline" asChild>
                        <a href="/api/export?format=csv" download>
                            <Download className="mr-2 h-4 w-4" /> Export as CSV
                        </a>
                    </Button>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Account</CardTitle>
                    <CardDescription>Signed in as {email ?? 'unknown'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-4 text-sm">
                        <Link href="/privacy" className="text-primary hover:underline">Privacy policy</Link>
                        <Link href="/terms" className="text-primary hover:underline">Terms of use</Link>
                    </div>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="destructive">
                                <Trash2 className="mr-2 h-4 w-4" /> Delete account
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Delete your account?</DialogTitle>
                                <DialogDescription>
                                    This permanently deletes your account and all your tasks, projects, research ideas
                                    and progress. It can&apos;t be undone. Export your data first if you want a copy.
                                    {entitlement?.isPro &&
                                        ' Deleting your account does not cancel your Google Play subscription; cancel it in Google Play first.'}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-2">
                                <Label htmlFor="confirm-delete">Type DELETE to confirm</Label>
                                <Input
                                    id="confirm-delete"
                                    value={confirmText}
                                    onChange={(e) => setConfirmText(e.target.value)}
                                    autoComplete="off"
                                />
                            </div>
                            <DialogFooter>
                                <Button
                                    variant="destructive"
                                    disabled={confirmText !== 'DELETE' || deleting}
                                    onClick={handleDelete}
                                >
                                    {deleting ? 'Deleting…' : 'Delete permanently'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>
        </div>
    )
}
