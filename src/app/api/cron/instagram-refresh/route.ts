
import { NextRequest, NextResponse } from 'next/server'
import { refreshStoredInstagramToken } from '@/lib/instagramTokenService'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET

    if (!cronSecret) {
      console.error('CRON_SECRET is not configured.')

      return NextResponse.json(
        {
          success: false,
          message: 'Cron authentication is not configured.',
        },
        { status: 500 }
      )
    }

    const authorization = request.headers.get('authorization')

    if (authorization !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        {
          success: false,
          message: 'Unauthorized.',
        },
        { status: 401 }
      )
    }

    const result = await refreshStoredInstagramToken()

    return NextResponse.json(result)
  } catch (error) {
    console.error('Instagram Cron refresh failed:', error)

    return NextResponse.json(
      {
        success: false,
        message: 'Scheduled Instagram refresh failed.',
      },
      { status: 500 }
    )
  }
}
