'use client'

import { useEffect } from 'react'

/** Registers /sw.js (offline fallback page). Production only, so dev reloads stay simple. */
export function ServiceWorkerRegister() {
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
        navigator.serviceWorker.register('/sw.js').catch(() => {})
    }, [])
    return null
}
