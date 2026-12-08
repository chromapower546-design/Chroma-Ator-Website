/**
 * Password and session-token helpers.
 *
 * Passwords are stored as scrypt hashes. Legacy plaintext passwords can only
 * be verified for the one-time rotation flow; the admin server rejects them.
 */
const crypto = require('crypto');

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;
const PREFIX = 'scrypt';

function deriveKey(password, salt, keyLength, options) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keyLength, options, (err, derived) => {
      if (err) reject(err);
      else resolve(derived);
    });
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await deriveKey(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAX_MEMORY,
  });
  return `${PREFIX}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
}

function isPasswordHash(value) {
  return typeof value === 'string' && value.startsWith(`${PREFIX}$`);
}

async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || typeof stored !== 'string' || !stored) {
    return false;
  }

  // Backward compatibility for databases seeded before password hashing.
  if (!isPasswordHash(stored)) {
    const supplied = Buffer.from(password);
    const expected = Buffer.from(stored);
    return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
  }

  const parts = stored.split('$');
  if (parts.length !== 6) return false;

  const [, nRaw, rRaw, pRaw, salt, hashHex] = parts;
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  if (![N, r, p].every(Number.isInteger) || !salt || !/^[a-f0-9]+$/i.test(hashHex)) {
    return false;
  }

  const expected = Buffer.from(hashHex, 'hex');
  if (!expected.length) return false;

  const actual = await deriveKey(password, salt, expected.length, {
    N,
    r,
    p,
    maxmem: MAX_MEMORY,
  });
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 12) {
    return 'Password must be at least 12 characters.';
  }
  if (password.length > 256) {
    return 'Password must be 256 characters or fewer.';
  }
  return null;
}

function hashToken(token, secret) {
  return crypto.createHmac('sha256', secret).update(String(token)).digest('hex');
}

module.exports = {
  hashPassword,
  verifyPassword,
  isPasswordHash,
  validatePassword,
  hashToken,
};
