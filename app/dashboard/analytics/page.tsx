'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Lock, Sparkles } from 'lucide-react'
import { useEntitlement } from '@/lib/hooks/use-entitlement'
import { getAnalyticsActivity } from '@/lib/actions/analytics'
import { dailySeries, weeklySeries, heatLevel, ANALYTICS_DAYS } from '@/lib/analytics/aggregate'
import { PRO_FEATURES } from '@/lib/billing/config'

const HEAT_CLASSES = [
    'bg-muted',
    'bg-emerald-200 dark:bg-emerald-900',
    'bg-emerald-300 dark:bg-emerald-700',
    'bg-emerald-500 dark:bg-emerald-500',
    'bg-emerald-700 dark:bg-emerald-300',
]

function shortDate(key: string) {
    const [y, m, d] = key.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function ProGate() {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5" /> Analytics is part of Pro
                </CardTitle>
                <CardDescription>See how your progress builds over time.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {PRO_FEATURES.map((f) => (
                        <li key={f}>{f}</li>
                    ))}
                </ul>
                <Button asChild>
                    <Link href="/dashboard/upgrade">
                        <Sparkles className="mr-2 h-4 w-4" /> See Pro plans
                    </Link>
                </Button>
            </CardContent>
        </Card>
    )
}

function AnalyticsCharts() {
    const { data: entries = [], isLoading, error } = useQuery({
        queryKey: ['analytics-activity'],
        queryFn: getAnalyticsActivity,
        staleTime: 5 * 60 * 1000,
    })

    const daily = useMemo(() => dailySeries(entries, ANALYTICS_DAYS), [entries])
    const last30 = daily.slice(-30)
    const weekly = useMemo(() => weeklySeries(daily), [daily])
    const maxXp = Math.max(0, ...daily.map((d) => d.xp))
    const totals = daily.reduce(
        (acc, d) => ({ xp: acc.xp + d.xp, tasks: acc.tasks + d.tasks, active: acc.active + (d.xp > 0 ? 1 : 0) }),
        { xp: 0, tasks: 0, active: 0 }
    )

    // Heatmap: columns are weeks (Mon-Sun), oldest left. Pad the first week.
    const firstOffset = daily.length ? (new Date(daily[0].date + 'T00:00:00').getDay() + 6) % 7 : 0
    const cells: (typeof daily[number] | null)[] = [...Array(firstOffset).fill(null), ...daily]
    const columns: (typeof cells)[] = []
    for (let i = 0; i < cells.length; i += 7) columns.push(cells.slice(i, i + 7))

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        )
    }
    if (error) {
        return <p className="text-sm text-destructive">Couldn&apos;t load analytics. Please try again.</p>
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">XP, last 12 weeks</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold">{totals.xp}</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Tasks completed</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold">{totals.tasks}</div></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Active days</CardTitle></CardHeader>
                    <CardContent><div className="text-2xl font-bold">{totals.active}/{ANALYTICS_DAYS}</div></CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Productivity heatmap</CardTitle>
                    <CardDescription>XP earned each day over the last 12 weeks</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-1 overflow-x-auto pb-2" role="img" aria-label="Daily XP heatmap">
                        {columns.map((col, ci) => (
                            <div key={ci} className="flex flex-col gap-1">
                                {col.map((cell, ri) =>
                                    cell ? (
                                        <div
                                            key={cell.date}
                                            title={`${shortDate(cell.date)}: ${cell.xp} XP`}
                                            className={`h-3.5 w-3.5 rounded-sm ${HEAT_CLASSES[heatLevel(cell.xp, maxXp)]}`}
                                        />
                                    ) : (
                                        <div key={`pad-${ri}`} className="h-3.5 w-3.5" />
                                    )
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                        Less
                        {HEAT_CLASSES.map((c) => (
                            <span key={c} className={`h-3 w-3 rounded-sm ${c}`} />
                        ))}
                        More
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>XP over the last 30 days</CardTitle>
                </CardHeader>
                <CardContent className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={last30} margin={{ left: -20, right: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis dataKey="date" tickFormatter={shortDate} fontSize={12} minTickGap={24} />
                            <YAxis fontSize={12} allowDecimals={false} />
                            <Tooltip labelFormatter={(l) => shortDate(String(l))} />
                            <Area type="monotone" dataKey="xp" name="XP" stroke="#10b981" fill="#10b98133" />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Weekly breakdown</CardTitle>
                    <CardDescription>Tasks, projects and research ideas per week</CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weekly} margin={{ left: -20, right: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis dataKey="week" tickFormatter={shortDate} fontSize={12} />
                            <YAxis fontSize={12} allowDecimals={false} />
                            <Tooltip labelFormatter={(l) => `Week of ${shortDate(String(l))}`} />
                            <Legend />
                            <Bar dataKey="tasks" name="Tasks" stackId="a" fill="#3b82f6" />
                            <Bar dataKey="projects" name="Projects" stackId="a" fill="#f59e0b" />
                            <Bar dataKey="ideas" name="Ideas" stackId="a" fill="#8b5cf6" />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    )
}

export default function AnalyticsPage() {
    const { data: entitlement, isLoading } = useEntitlement()

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
                <p className="text-muted-foreground">Your progress over the last 12 weeks</p>
            </div>
            {isLoading ? <Skeleton className="h-40 w-full" /> : entitlement?.isPro ? <AnalyticsCharts /> : <ProGate />}
        </div>
    )
}
