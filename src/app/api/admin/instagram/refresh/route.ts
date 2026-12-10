
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { refreshStoredInstagramToken } from '@/lib/instagramTokenService'

export async function POST() {
  try {
    await requireAdmin()

    const result = await refreshStoredInstagramToken()

    return NextResponse.json(result)
  } catch (error) {
    console.error('Instagram refresh endpoint failed:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Instagram token refresh check failed.',
      },
      { status: 500 }
    )
  }
}