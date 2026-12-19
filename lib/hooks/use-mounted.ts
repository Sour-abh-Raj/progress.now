import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * Hook to ensure component is mounted before rendering
 * Prevents hydration mismatches between server and client
 */
export function useMounted() {
    return useSyncExternalStore(
        subscribe,
        () => true,
        () => false
    )
}
