const crypto = require('crypto');
const cfg = require('../config.cjs');

function toKeyBuffer(s, encoding = 'utf8') {
  if (!s) throw new Error('Missing key/iv value');
  if (encoding === 'base64') return Buffer.from(s, 'base64');
  if (encoding === 'hex') return Buffer.from(s, 'hex');
  return Buffer.from(s, 'utf8');
}

function encryptMapString(mapString) {
  const keyBuf = toKeyBuffer(cfg.KEY1, cfg.KEY_ENCODING);
  const ivBuf = toKeyBuffer(cfg.KEY2, cfg.KEY_ENCODING);

  if (![16, 24, 32].includes(keyBuf.length)) {
    throw new Error(`Invalid KEY1 length ${keyBuf.length}. Expected 16, 24 or 32 bytes`);
  }
  if (ivBuf.length !== 16) {
    throw new Error(`Invalid KEY2/IV length ${ivBuf.length}. Expected 16 bytes`);
  }

  const algorithm = keyBuf.length === 16 ? 'aes-128-cbc' : 'aes-256-cbc';

  const cipher = crypto.createCipheriv(algorithm, keyBuf, ivBuf);
  let encrypted = cipher.update(mapString, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  return encrypted;
}

module.exports = { encryptMapString };
