
import 'server-only'

import { getStoredInstagramToken } from '@/lib/instagramTokenService'

export interface InstagramPost {
  id: string
  image: string
  caption: string
  date: string
  permalink: string
  type: 'image' | 'video'
  username: string
}

interface InstagramMediaResponse {
  id: string
  caption?: string
  media_url: string
  thumbnail_url?: string
  permalink: string
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
  timestamp: string
  username: string
}

interface InstagramApiResponse {
  data: InstagramMediaResponse[]
  paging?: {
    cursors?: {
      before?: string
      after?: string
    }
    next?: string
  }
}

/**
 * Fetch the latest Instagram posts for APTM.
 *
 * The Instagram access token is retrieved from the encrypted
 * database token store and decrypted server-side.
 */
export async function fetchInstagramMedia(): Promise<InstagramPost[]> {
  const userId = process.env.IG_USER_ID

  if (!userId) {
    console.warn(
      'Instagram integration not configured: IG_USER_ID is missing.'
    )
    return []
  }

  const accessToken = await getStoredInstagramToken()

  const url =
    `https://graph.instagram.com/${userId}/media` +
    `?fields=id,caption,media_url,thumbnail_url,permalink,media_type,timestamp,username` +
    `&limit=8` +
    `&access_token=${encodeURIComponent(accessToken)}`

  const response = await fetch(url, {
    next: {
      revalidate: 900,
    },
  })

  if (!response.ok) {
    const responseBody = await response.text()

    let errorMessage = 'Unknown Instagram API error'
    let errorCode: number | string = 'unknown'
    let errorSubcode: number | string = 'unknown'

    try {
      const parsed = JSON.parse(responseBody)

      if (parsed.error) {
        errorMessage = parsed.error.message || errorMessage
        errorCode = parsed.error.code ?? errorCode
        errorSubcode = parsed.error.error_subcode ?? errorSubcode
      }
    } catch {
      errorMessage = responseBody || errorMessage
    }

    console.error('Instagram API diagnostic:', {
      status: response.status,
      message: errorMessage,
      code: errorCode,
      subcode: errorSubcode,
    })

    throw new Error(
      `Instagram API error ${response.status}: ${errorMessage} (code: ${errorCode}, subcode: ${errorSubcode})`
    )
  }

  const data: InstagramApiResponse = await response.json()

  if (!data.data || !Array.isArray(data.data)) {
    throw new Error('Invalid response format from Instagram API')
  }

  return data.data
    .filter((item) => {
      return Boolean(
        item.id &&
          item.media_url &&
          item.permalink &&
          item.timestamp &&
          item.username
      )
    })
    .map((item): InstagramPost => ({
      id: item.id,

      image:
        item.media_type === 'VIDEO' && item.thumbnail_url
          ? item.thumbnail_url
          : item.media_url,

      caption: item.caption || '',
      date: item.timestamp,
      permalink: item.permalink,

      type: item.media_type === 'VIDEO' ? 'video' : 'image',

      username: item.username,
    }))
    .slice(0, 3)
}
