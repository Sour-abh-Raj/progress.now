import type { MetadataRoute } from 'next'

/** Web app manifest. The Android app (Trusted Web Activity) is generated from these values. */
export default function manifest(): MetadataRoute.Manifest {
    return {
        id: '/dashboard',
        name: 'Progress Now',
        short_name: 'Progress Now',
        description: 'Track your tasks, projects and research ideas with XP, levels and streaks.',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f172a',
        theme_color: '#10b981',
        categories: ['productivity'],
        icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
    }
}
