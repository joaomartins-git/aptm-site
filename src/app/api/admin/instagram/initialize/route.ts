
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { initializeInstagramTokenStore } from '@/lib/instagramTokenService'

export async function POST() {
  // Only authenticated administrators may initialize the token store.
  await requireAdmin()

  try {
    const result = await initializeInstagramTokenStore()

    return NextResponse.json(result)
  } catch (error) {
    console.error('Instagram token initialization failed:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Failed to initialize Instagram token store.',
      },
      { status: 500 }
    )
  }
}
