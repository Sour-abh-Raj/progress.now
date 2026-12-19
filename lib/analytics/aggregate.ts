/** Pure aggregation helpers for the Analytics page. Dates are local calendar days (YYYY-MM-DD). */

/** How far back the Analytics page looks (12 weeks). */
export const ANALYTICS_DAYS = 84

export type ActivityEntry = {
    activity_type: 'task_completed' | 'project_completed' | 'research_created' | 'streak_updated'
    xp_earned: number
    created_at: string
}

export type DailyPoint = { date: string; xp: number; tasks: number; projects: number; ideas: number }

export function toDayKey(d: Date): string {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
}

/** One point per day for the last `days` days, oldest first, including empty days. */
export function dailySeries(entries: ActivityEntry[], days: number, today: Date = new Date()): DailyPoint[] {
    const points = new Map<string, DailyPoint>()
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
        const key = toDayKey(d)
        points.set(key, { date: key, xp: 0, tasks: 0, projects: 0, ideas: 0 })
    }
    for (const e of entries) {
        const p = points.get(toDayKey(new Date(e.created_at)))
        if (!p) continue
        p.xp += e.xp_earned
        if (e.activity_type === 'task_completed') p.tasks++
        else if (e.activity_type === 'project_completed') p.projects++
        else if (e.activity_type === 'research_created') p.ideas++
    }
    return [...points.values()]
}

export type WeeklyPoint = { week: string; xp: number; tasks: number; projects: number; ideas: number }

/** Sum daily points into weeks starting Monday, labelled by the Monday's date. */
export function weeklySeries(daily: DailyPoint[]): WeeklyPoint[] {
    const weeks = new Map<string, WeeklyPoint>()
    for (const p of daily) {
        const [y, m, d] = p.date.split('-').map(Number)
        const date = new Date(y, m - 1, d)
        const offset = (date.getDay() + 6) % 7 // Monday = 0
        const monday = toDayKey(new Date(y, m - 1, d - offset))
        const w = weeks.get(monday) ?? { week: monday, xp: 0, tasks: 0, projects: 0, ideas: 0 }
        w.xp += p.xp
        w.tasks += p.tasks
        w.projects += p.projects
        w.ideas += p.ideas
        weeks.set(monday, w)
    }
    return [...weeks.values()]
}

/** Heatmap intensity 0-4 relative to the busiest day. */
export function heatLevel(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
    if (value <= 0 || max <= 0) return 0
    const ratio = value / max
    if (ratio > 0.75) return 4
    if (ratio > 0.5) return 3
    if (ratio > 0.25) return 2
    return 1
}
