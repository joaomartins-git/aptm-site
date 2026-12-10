
import 'server-only'
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

interface EncryptedInstagramToken {
  encryptedToken: string
  encryptionIv: string
  encryptionAuthTag: string
}

/**
 * Retrieves and validates the encryption key.
 * The key must be a Base64-encoded 32-byte value.
 */
function getEncryptionKey(): Buffer {
  const secret = process.env.IG_TOKEN_ENCRYPTION_KEY

  if (!secret) {
    throw new Error(
      'IG_TOKEN_ENCRYPTION_KEY environment variable is missing.'
    )
  }

  const key = Buffer.from(secret, 'base64')

  if (
    key.length !== 32 ||
    key.toString('base64') !== secret
  ) {
    throw new Error(
      'IG_TOKEN_ENCRYPTION_KEY must be a valid Base64-encoded 32-byte key.'
    )
  }

  return key
}

/**
 * Encrypts an Instagram access token using AES-256-GCM.
 */
export function encryptInstagramToken(
  token: string
): EncryptedInstagramToken {
  if (!token || !token.trim()) {
    throw new Error('Cannot encrypt an empty Instagram token.')
  }

  const key = getEncryptionKey()
  const iv = randomBytes(IV_LENGTH)

  const cipher = createCipheriv(ALGORITHM, key, iv)

  const encrypted = Buffer.concat([
    cipher.update(token, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  return {
    encryptedToken: encrypted.toString('hex'),
    encryptionIv: iv.toString('hex'),
    encryptionAuthTag: authTag.toString('hex'),
  }
}

/**
 * Decrypts an Instagram access token.
 * Authentication fails if the encrypted data or key is incorrect.
 */
export function decryptInstagramToken(
  encryptedData: EncryptedInstagramToken
): string {
  const key = getEncryptionKey()

  const iv = Buffer.from(encryptedData.encryptionIv, 'hex')
  const authTag = Buffer.from(
    encryptedData.encryptionAuthTag,
    'hex'
  )
  const encrypted = Buffer.from(
    encryptedData.encryptedToken,
    'hex'
  )

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== 16 ||
    encrypted.length === 0
  ) {
    throw new Error('Invalid encrypted Instagram token data.')
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv)

  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}
