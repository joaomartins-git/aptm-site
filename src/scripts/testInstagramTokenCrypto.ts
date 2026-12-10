
import {
  encryptInstagramToken,
  decryptInstagramToken,
} from '@/lib/instagramTokenCrypto'

const testToken = 'APTМ_TEST_TOKEN_123456789'

const encrypted = encryptInstagramToken(testToken)
const decrypted = decryptInstagramToken(encrypted)

if (decrypted !== testToken) {
  throw new Error('Instagram token encryption test failed.')
}

console.log('Encryption test passed.')
console.log('Encrypted token is different from original:', encrypted.encryptedToken !== testToken)
console.log('Decryption successfully restored the original token.')
