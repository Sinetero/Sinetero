'use client'

import React, { useRef, useState } from 'react'
import { uploadFileToImageKit } from '@/lib/uploadToImageKitBrowser'

const ALLOWED_EXTENSIONS = ['mp4', 'webm', 'mov']
const MAX_VIDEO_MB = 50

// Uploads a video straight from the browser to ImageKit with a signed one-time
// token. The server enforces the allowed video types and the size limit.
export function VideoUploadButton({ folder = '/sinetero/videos', onSuccess, children }) {
  const inputRef = useRef(null)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const upload = async (file) => {
    const extension = file.name.split('.').pop()?.toLowerCase() || ''
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      alert(
        `Unsupported file type. Please upload a ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()} video.`
      )
      return
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      alert(
        `Video is too large. Maximum size is ${MAX_VIDEO_MB}MB — please compress it and try again.`
      )
      return
    }

    setIsUploading(true)
    setProgress(0)

    try {
      const data = await uploadFileToImageKit(file, folder, { onProgress: setProgress })

      onSuccess({
        url: data.url,
        // ImageKit renders a still frame from any uploaded video at this URL.
        posterUrl: `${data.url}/ik-thumbnail.jpg`,
        fileId: data.fileId,
      })
    } catch (error) {
      console.error('Video upload error:', error)
      alert(error?.message || 'Video upload failed. Please try again.')
    } finally {
      setIsUploading(false)
      setProgress(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',')}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) upload(file)
        }}
      />
      {children({ open: () => inputRef.current?.click(), isUploading, progress })}
    </>
  )
}
