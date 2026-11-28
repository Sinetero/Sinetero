'use client'

import React, { useRef, useState } from 'react'
import { compressImage } from '@/lib/compressImage'
import { uploadFileToImageKit } from '@/lib/uploadToImageKitBrowser'

const MAX_INPUT_BYTES = 40 * 1024 * 1024 // what may be picked, before compression
const MAX_STORED_BYTES = 10 * 1024 * 1024 // what may be stored
const NOTE_MS = 6000

const readableSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

export function ImageKitUploadWidget({
  options = {},
  onSuccess,
  onError,
  onOpen,
  onClose,
  onQueuesEnd,
  onAbort,
  children,
}) {
  const fileInputRef = useRef(null)
  const noteTimer = useRef(null)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [note, setNote] = useState('')

  const maxFiles = options.maxFiles ?? 1
  const isMultiple = options.multiple ?? maxFiles > 1

  const allowedFormats = options.clientAllowedFormats || ['jpg', 'jpeg', 'png', 'webp']
  const acceptAttr = allowedFormats.map((fmt) => (fmt.startsWith('.') ? fmt : `.${fmt}`)).join(',')

  const handleOpen = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    // Safety timeout: If user cancels file picker dialog, reset any loading state
    const handleFocusBack = () => {
      setTimeout(() => {
        if (!fileInputRef.current?.files || fileInputRef.current.files.length === 0) {
          setIsUploading(false)
          setProgress(0)
          onAbort?.()
          onClose?.()
        }
      }, 600)
    }
    window.addEventListener('focus', handleFocusBack, { once: true })

    fileInputRef.current?.click()
  }

  const handleFileChange = async (event) => {
    const files = event.target.files
    if (!files || files.length === 0) {
      setIsUploading(false)
      setProgress(0)
      onAbort?.()
      onClose?.()
      return
    }

    if (files.length > maxFiles) {
      const msg = `You can only upload up to ${maxFiles} file${maxFiles > 1 ? 's' : ''} at a time.`
      alert(msg)
      onError?.(new Error(msg))
      setIsUploading(false)
      onClose?.()
      return
    }

    // Signal that upload is actually beginning now that file is selected
    onOpen?.()
    setIsUploading(true)
    setProgress(5)
    setNote('')

    const folder = options.folder || 'sinetero'

    try {
      const fileList = Array.from(files)
      let completed = 0
      let pickedBytes = 0
      let storedBytes = 0

      for (const file of fileList) {
        if (file.size > MAX_INPUT_BYTES) {
          throw new Error(`"${file.name}" is larger than ${readableSize(MAX_INPUT_BYTES)}.`)
        }
        const ready = await compressImage(file, folder)
        if (ready.size > MAX_STORED_BYTES) {
          throw new Error(
            `"${file.name}" is still larger than ${readableSize(MAX_STORED_BYTES)} after compression.`
          )
        }

        const data = await uploadFileToImageKit(ready, folder, {
          onProgress: (percent) =>
            setProgress(Math.round((completed * 100 + percent) / fileList.length)),
        })

        completed++
        pickedBytes += file.size
        storedBytes += ready.size

        onSuccess?.({
          fileId: data.fileId,
          url: data.url,
          name: data.name,
          size: data.size,
          filePath: data.filePath,
          thumbnailUrl: data.thumbnailUrl,
          width: data.width,
          height: data.height,
          info: {
            secure_url: data.url,
            url: data.url,
            public_id: data.fileId,
            fileId: data.fileId,
            width: data.width,
            height: data.height,
            original_filename: data.name,
          },
        })
      }

      if (storedBytes < pickedBytes) {
        setNote(`Compressed ${readableSize(pickedBytes)} → ${readableSize(storedBytes)}`)
        clearTimeout(noteTimer.current)
        noteTimer.current = setTimeout(() => setNote(''), NOTE_MS)
      }

      onQueuesEnd?.()
    } catch (err) {
      console.error('ImageKit upload error:', err)
      onError?.(err)
      alert(err?.message || 'Image upload failed. Please try again.')
    } finally {
      setIsUploading(false)
      setProgress(0)
      onClose?.()
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptAttr}
        multiple={isMultiple}
        onChange={handleFileChange}
        className="hidden"
        style={{ display: 'none' }}
      />
      {children({ open: handleOpen, isUploading, progress })}
      {note && (
        <span
          role="status"
          className="fixed bottom-4 left-4 z-[1000000] rounded-lg bg-ink px-4 py-2.5 text-xs font-bold text-white shadow-soft"
        >
          {note}
        </span>
      )}
    </>
  )
}

export default ImageKitUploadWidget
