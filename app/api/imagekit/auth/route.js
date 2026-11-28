import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/adminAuth'
import { UPLOAD_TYPES, createUploadToken, uploadFileName } from '@/lib/imagekitToken'
import { safeUploadFolder } from '@/lib/uploadRules'

export const dynamic = 'force-dynamic'

// Issues a one-time upload token. Only signed-in admins may upload.
export async function POST(request) {
  const admin = await requireAdmin()
  if (admin.ok === false) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const { fileName, fileType, folder } = body || {}
  if (typeof fileType !== 'string' || !Object.hasOwn(UPLOAD_TYPES, fileType)) {
    return NextResponse.json({ error: 'This file type is not allowed.' }, { status: 400 })
  }

  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY
  if (!publicKey || !privateKey) {
    console.error('ImageKit keys are not configured.')
    return NextResponse.json({ error: 'Image uploads are not configured.' }, { status: 500 })
  }

  return NextResponse.json(
    createUploadToken({
      fileName: uploadFileName(fileName, fileType),
      fileType,
      folder: safeUploadFolder(folder),
      publicKey,
      privateKey,
    }),
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
