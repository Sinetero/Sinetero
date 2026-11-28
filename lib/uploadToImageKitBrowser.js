// Browser upload: ask our server for a signed token, then send the file straight to
// ImageKit (large files would not fit through a serverless function).
const UPLOAD_URL = 'https://upload.imagekit.io/api/v2/files/upload'

export async function uploadFileToImageKit(file, folder, { onProgress } = {}) {
  const auth = await fetch('/api/imagekit/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: file.name, fileType: file.type, folder }),
  })
  const signed = await auth.json().catch(() => ({}))
  if (!auth.ok || !signed.token) {
    throw new Error(
      auth.status === 401 ? 'Please sign in as admin again.' : signed.error || 'Could not start the upload.'
    )
  }

  const form = new FormData()
  form.append('file', file, signed.fields.fileName)
  form.append('token', signed.token)
  Object.entries(signed.fields).forEach(([key, value]) => form.append(key, value))

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', UPLOAD_URL)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      let body = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && body?.url) resolve(body)
      else reject(new Error(body?.message || `Upload failed (${xhr.status})`))
    }
    xhr.onerror = () => reject(new Error('Network error while uploading.'))
    xhr.send(form)
  })
}
