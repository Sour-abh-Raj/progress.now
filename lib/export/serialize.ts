/** Turn rows into CSV (RFC 4180) with a header row from the union of keys. */
export function toCsv(rows: Record<string, unknown>[]): string {
    if (rows.length === 0) return ''
    const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))]
    const escape = (value: unknown): string => {
        if (value === null || value === undefined) return ''
        const s = Array.isArray(value)
            ? value.join('; ')
            : typeof value === 'object'
              ? JSON.stringify(value)
              : String(value)
        // Neutralise spreadsheet formulas, then quote when needed.
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
        return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
    }
    const lines = [headers.join(',')]
    for (const row of rows) lines.push(headers.map((h) => escape(row[h])).join(','))
    return lines.join('\r\n')
}

export type ExportBundle = Record<string, Record<string, unknown>[]>

/** One CSV document with a section per table, so a single download holds everything. */
export function bundleToCsv(bundle: ExportBundle): string {
    return Object.entries(bundle)
        .map(([table, rows]) => `# ${table}\r\n${rows.length ? toCsv(rows) : '(no rows)'}`)
        .join('\r\n\r\n')
}
