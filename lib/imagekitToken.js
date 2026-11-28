// SERVER ONLY - signs ImageKit uploads with the private key.
//
// Uses ImageKit's V2 upload API: the token is a short-lived JWT that covers every
// upload parameter, so the browser can't change the folder, drop the size/type
// checks, or reuse it for something else.
import crypto from 'node:crypto'

const MB = 1024 * 1024

// SVG is deliberately not allowed: it can carry scripts.
export const UPLOAD_TYPES = {
  'image/jpeg': { extension: 'jpg', maxBytes: 10 * MB },
  'image/png': { extension: 'png', maxBytes: 10 * MB },
  'image/webp': { extension: 'webp', maxBytes: 10 * MB },
  'image/avif': { extension: 'avif', maxBytes: 10 * MB },
  'image/gif': { extension: 'gif', maxBytes: 10 * MB },
  'video/mp4': { extension: 'mp4', maxBytes: 50 * MB },
  'video/webm': { extension: 'webm', maxBytes: 50 * MB },
  'video/quicktime': { extension: 'mov', maxBytes: 50 * MB },
}

const TOKEN_TTL_SECONDS = 10 * 60

const b64url = (value) => Buffer.from(value).toString('base64url')

// "My Photo (1).JPG" + image/jpeg -> "my-photo-1.jpg". The extension comes from
// the allowed type, never from the supplied name.
export function uploadFileName(name, type) {
  const base = String(name || '')
    .replace(/\.[^.]*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return `${base || 'upload'}.${UPLOAD_TYPES[type].extension}`
}

// `folder` must already be sanitised (see lib/uploadRules.js).
export function createUploadToken({ fileName, fileType, folder, publicKey, privateKey }) {
  // Everything here (except the file and the token itself) must be sent by the
  // browser exactly as signed.
  const fields = {
    fileName,
    folder,
    useUniqueFileName: 'true',
    checks: `"file.size" <= "${UPLOAD_TYPES[fileType].maxBytes}" AND "file.mime" IN ["${fileType}"]`,
  }
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'HS256', typ: 'JWT', kid: publicKey }
  // `jti` keeps tokens unique: ImageKit accepts each token only once.
  const payload = { ...fields, iat: now, exp: now + TOKEN_TTL_SECONDS, jti: crypto.randomUUID() }
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`
  const signature = crypto.createHmac('sha256', privateKey).update(unsigned).digest('base64url')
  return { token: `${unsigned}.${signature}`, fields }
}
