/**
 * Details shown on the privacy policy, terms and account deletion pages.
 * Fill these in before release: Google Play requires a working contact and
 * a public privacy policy URL. Set NEXT_PUBLIC_SUPPORT_EMAIL in Vercel.
 */
export const LEGAL = {
    appName: 'Progress Now',
    developerName: process.env.NEXT_PUBLIC_DEVELOPER_NAME || 'Progress Now',
    supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@example.com',
    effectiveDate: '2026-12-19',
}
