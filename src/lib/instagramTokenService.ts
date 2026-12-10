
import 'server-only'

import { db } from '@/db'
import { instagramTokenStore } from '@/db/schema'
import { eq, sql } from 'drizzle-orm'
import {
  encryptInstagramToken,
  decryptInstagramToken,
} from '@/lib/instagramTokenCrypto'

interface InstagramRefreshResponse {
  access_token: string
  token_type: string
  expires_in: number
}

const REFRESH_THRESHOLD_DAYS = 7

async function refreshInstagramAccessToken(
  currentToken: string
): Promise<InstagramRefreshResponse> {
  const url = new URL(
    'https://graph.instagram.com/refresh_access_token'
  )

  url.searchParams.set('grant_type', 'ig_refresh_token')
  url.searchParams.set('access_token', currentToken)

  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      `Instagram token refresh failed: ${
        data.error?.message || 'Unknown Meta API error'
      }`
    )
  }

  if (
    !data.access_token ||
    !Number.isFinite(data.expires_in) ||
    data.expires_in <= 0
  ) {
    throw new Error('Invalid Instagram token refresh response.')
  }

  return data as InstagramRefreshResponse
}

/**
 * Initializes the encrypted Instagram token store.
 *
 * If a token is already stored, no action is taken.
 * Otherwise, the existing environment token is refreshed
 * and its new expiry information is saved in Neon.
 */
export async function initializeInstagramTokenStore() {
  const existing = await db
    .select()
    .from(instagramTokenStore)
    .where(eq(instagramTokenStore.id, 'primary'))
    .limit(1)

  if (existing.length > 0) {
    return {
      success: true,
      initialized: false,
      message: 'Instagram token store is already initialized.',
    }
  }

  const currentToken = process.env.IG_ACCESS_TOKEN

  if (!currentToken) {
    throw new Error('IG_ACCESS_TOKEN is not configured.')
  }

  const refreshed = await refreshInstagramAccessToken(currentToken)

  const encrypted = encryptInstagramToken(refreshed.access_token)

  const now = new Date()
  const expiresAt = new Date(
    now.getTime() + refreshed.expires_in * 1000
  )

  await db
    .insert(instagramTokenStore)
    .values({
      id: 'primary',
      encryptedToken: encrypted.encryptedToken,
      encryptionIv: encrypted.encryptionIv,
      encryptionAuthTag: encrypted.encryptionAuthTag,
      expiresAt,
      lastRefreshedAt: now,
      lastRefreshAttemptAt: now,
      lastRefreshError: null,
      updatedAt: now,
    })
    .onConflictDoNothing()

  return {
    success: true,
    initialized: true,
    expiresAt: expiresAt.toISOString(),
  }
}

/**
 * Retrieves the stored Instagram token from Neon
 * and decrypts it for server-side use.
 */
export async function getStoredInstagramToken(): Promise<string> {
  const records = await db
    .select()
    .from(instagramTokenStore)
    .where(eq(instagramTokenStore.id, 'primary'))
    .limit(1)

  const storedToken = records[0]

  if (!storedToken) {
    throw new Error(
      'Instagram token store has not been initialized.'
    )
  }

  return decryptInstagramToken({
    encryptedToken: storedToken.encryptedToken,
    encryptionIv: storedToken.encryptionIv,
    encryptionAuthTag: storedToken.encryptionAuthTag,
  })
}


/**
 * Refreshes the stored Instagram token when it is approaching expiry.
 *
 * A PostgreSQL transaction-level advisory lock prevents concurrent
 * refresh operations from processing the same token simultaneously.
 *
 * Tokens are refreshed when they have 7 days or less remaining.
 * The existing token is preserved if the refresh fails.
 */
export async function refreshStoredInstagramToken() {
  try {
    return await db.transaction(async (tx) => {
      // Only one refresh operation can hold this lock at a time.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(741258963)`
      )

      const records = await tx
        .select()
        .from(instagramTokenStore)
        .where(eq(instagramTokenStore.id, 'primary'))
        .limit(1)

      const storedToken = records[0]

      if (!storedToken) {
        throw new Error(
          'Instagram token store has not been initialized.'
        )
      }

      const now = new Date()

      const daysUntilExpiry =
        (storedToken.expiresAt.getTime() - now.getTime()) /
        (1000 * 60 * 60 * 24)

      // No refresh is needed yet.
      if (daysUntilExpiry > REFRESH_THRESHOLD_DAYS) {
        return {
          success: true,
          refreshed: false,
          expiresAt: storedToken.expiresAt.toISOString(),
          message: 'Instagram token does not need refreshing yet.',
        }
      }

      // Record the attempt inside the transaction.
      await tx
        .update(instagramTokenStore)
        .set({
          lastRefreshAttemptAt: now,
          updatedAt: now,
        })
        .where(eq(instagramTokenStore.id, 'primary'))

      const currentToken = decryptInstagramToken({
        encryptedToken: storedToken.encryptedToken,
        encryptionIv: storedToken.encryptionIv,
        encryptionAuthTag: storedToken.encryptionAuthTag,
      })

      // Ask Meta for a refreshed token.
      const refreshed = await refreshInstagramAccessToken(
        currentToken
      )

      // Encrypt the new token before saving it.
      const encrypted = encryptInstagramToken(
        refreshed.access_token
      )

      const refreshedAt = new Date()

      const expiresAt = new Date(
        refreshedAt.getTime() + refreshed.expires_in * 1000
      )

      // Replace the existing token only after a valid response.
      await tx
        .update(instagramTokenStore)
        .set({
          encryptedToken: encrypted.encryptedToken,
          encryptionIv: encrypted.encryptionIv,
          encryptionAuthTag: encrypted.encryptionAuthTag,
          expiresAt,
          lastRefreshedAt: refreshedAt,
          lastRefreshAttemptAt: refreshedAt,
          lastRefreshError: null,
          updatedAt: refreshedAt,
        })
        .where(eq(instagramTokenStore.id, 'primary'))

      return {
        success: true,
        refreshed: true,
        expiresAt: expiresAt.toISOString(),
        message: 'Instagram token refreshed successfully.',
      }
    })
  } catch (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : 'Unknown Instagram token refresh error.'

    console.error(
      'Instagram token refresh failed:',
      errorMessage
    )

    // Record the failed attempt without replacing the existing token.
    try {
      await db
        .update(instagramTokenStore)
        .set({
          lastRefreshAttemptAt: new Date(),
          lastRefreshError: errorMessage,
          updatedAt: new Date(),
        })
        .where(eq(instagramTokenStore.id, 'primary'))
    } catch (recordingError) {
      // Preserve the original refresh error if error recording fails.
      console.error(
        'Could not record Instagram refresh failure:',
        recordingError
      )
    }

    throw error
  }
}