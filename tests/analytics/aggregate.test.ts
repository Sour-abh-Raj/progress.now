import { describe, it, expect } from 'vitest'
import { dailySeries, weeklySeries, heatLevel, type ActivityEntry } from '@/lib/analytics/aggregate'
import { toCsv, bundleToCsv } from '@/lib/export/serialize'

const today = new Date(2026, 11, 19) // Sat 19 Dec 2026, local time

describe('analytics aggregation', () => {
    it('fills every day, oldest first', () => {
        const s = dailySeries([], 7, today)
        expect(s).toHaveLength(7)
        expect(s[0].date).toBe('2026-12-13')
        expect(s[6].date).toBe('2026-12-19')
        expect(s.every((p) => p.xp === 0)).toBe(true)
    })

    it('sums XP and counts by type, ignoring entries outside the range', () => {
        const entries: ActivityEntry[] = [
            { activity_type: 'task_completed', xp_earned: 20, created_at: new Date(2026, 11, 19, 9).toISOString() },
            { activity_type: 'task_completed', xp_earned: 10, created_at: new Date(2026, 11, 19, 18).toISOString() },
            { activity_type: 'research_created', xp_earned: 0, created_at: new Date(2026, 11, 18, 10).toISOString() },
            { activity_type: 'project_completed', xp_earned: 150, created_at: new Date(2026, 10, 1).toISOString() },
        ]
        const s = dailySeries(entries, 7, today)
        expect(s[6]).toMatchObject({ xp: 30, tasks: 2 })
        expect(s[5]).toMatchObject({ ideas: 1 })
        expect(s.reduce((a, p) => a + p.projects, 0)).toBe(0)
    })

    it('groups days into Monday-start weeks', () => {
        const w = weeklySeries(dailySeries([], 14, today))
        // 6 Dec (a Sunday) belongs to the week starting Mon 30 Nov
        expect(w.map((x) => x.week)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14'])
    })

    it('scales heat levels to the busiest day', () => {
        expect(heatLevel(0, 100)).toBe(0)
        expect(heatLevel(10, 100)).toBe(1)
        expect(heatLevel(60, 100)).toBe(3)
        expect(heatLevel(100, 100)).toBe(4)
    })
})

describe('export serialization', () => {
    it('quotes commas, quotes and newlines and joins arrays', () => {
        const csv = toCsv([{ title: 'Write, "draft"', tags: ['a', 'b'], notes: 'line1\nline2', n: 3 }])
        expect(csv).toBe('title,tags,notes,n\r\n"Write, ""draft""",a; b,"line1\nline2",3')
    })

    it('neutralises spreadsheet formulas', () => {
        expect(toCsv([{ title: '=HYPERLINK("x")' }])).toBe('title\r\n"\'=HYPERLINK(""x"")"')
    })

    it('writes a section per table', () => {
        expect(bundleToCsv({ todos: [{ id: 1 }], projects: [] })).toBe('# todos\r\nid\r\n1\r\n\r\n# projects\r\n(no rows)')
    })
})
