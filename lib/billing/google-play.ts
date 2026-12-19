import { createSign } from 'node:crypto'
import { ANDROID_PACKAGE_NAME } from './config'
import type { PlaySubscriptionV2 } from './entitlement-core'

/**
 * Minimal Google Play Developer API client (server only).
 *
 * Auth uses a Google Cloud service account that has been granted access to the
 * app in Play Console (Users and permissions > "View financial data" and
 * "Manage orders and subscriptions"). Its JSON key goes in the
 * GOOGLE_PLAY_SERVICE_ACCOUNT_JSON environment variable (Vercel project
 * settings). Never commit the key.
 */

const API_BASE = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications'
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher'

type ServiceAccount = { client_email: string; private_key: string; token_uri?: string }

let cachedToken: { value: string; expiresAt: number } | null = null

function readServiceAccount(): ServiceAccount {
    const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON
    if (!raw) throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is not configured')
    const parsed = JSON.parse(raw) as ServiceAccount
    if (!parsed.client_email || !parsed.private_key) {
        throw new Error('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is missing client_email or private_key')
    }
    return parsed
}

function base64url(input: string | Buffer): string {
    return Buffer.from(input).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

async function getAccessToken(): Promise<string> {
    if (cachedToken && cachedToken.expiresAt - 60_000 > Date.now()) return cachedToken.value

    const sa = readServiceAccount()
    const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token'
    const now = Math.floor(Date.now() / 1000)
    const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
    const claims = base64url(
        JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: tokenUri, iat: now, exp: now + 3600 })
    )
    const signer = createSign('RSA-SHA256')
    signer.update(`${header}.${claims}`)
    const signature = base64url(signer.sign(sa.private_key))

    const res = await fetch(tokenUri, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion: `${header}.${claims}.${signature}`,
        }),
    })
    if (!res.ok) throw new Error(`Google token request failed: ${res.status}`)
    const json = (await res.json()) as { access_token: string; expires_in: number }
    cachedToken = { value: json.access_token, expiresAt: Date.now() + json.expires_in * 1000 }
    return json.access_token
}

async function playFetch(path: string, init?: RequestInit) {
    const token = await getAccessToken()
    return fetch(`${API_BASE}/${encodeURIComponent(ANDROID_PACKAGE_NAME)}/${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init?.headers },
    })
}

/** purchases.subscriptionsv2.get */
export async function getSubscriptionV2(purchaseToken: string): Promise<PlaySubscriptionV2> {
    const res = await playFetch(`purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`)
    if (!res.ok) throw new Error(`Play subscription lookup failed: ${res.status}`)
    return (await res.json()) as PlaySubscriptionV2
}

/** purchases.subscriptions.acknowledge. Play refunds purchases not acknowledged within 3 days. */
export async function acknowledgeSubscription(productId: string, purchaseToken: string): Promise<void> {
    const res = await playFetch(
        `purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`,
        { method: 'POST', body: '{}' }
    )
    // 400 with "already acknowledged" is fine to ignore.
    if (!res.ok && res.status !== 400) throw new Error(`Play acknowledge failed: ${res.status}`)
}
