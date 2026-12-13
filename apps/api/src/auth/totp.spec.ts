import { base32Decode, base32Encode, hotp, verifyTotp } from './totp';
import { decryptSecret, encryptSecret } from './mfa-crypto';

const RFC_SECRET = Buffer.from('12345678901234567890');

describe('TOTP', () => {
  it('matches the RFC 4226 HOTP test vectors', () => {
    expect(hotp(RFC_SECRET, 0)).toBe('755224');
    expect(hotp(RFC_SECRET, 1)).toBe('287082');
  });

  it('round-trips base32', () => {
    expect(base32Decode(base32Encode(RFC_SECRET)).equals(RFC_SECRET)).toBe(true);
  });

  it('accepts the right code and rejects a wrong one', () => {
    const secret = base32Encode(RFC_SECRET);
    expect(verifyTotp(secret, '287082', 59_000, 0)).toBe(true);
    expect(verifyTotp(secret, '000000', 59_000, 0)).toBe(false);
  });

  it('allows one step of clock drift but not two', () => {
    const secret = base32Encode(RFC_SECRET);
    expect(verifyTotp(secret, '287082', 89_000, 1)).toBe(true);
    expect(verifyTotp(secret, '287082', 119_000, 1)).toBe(false);
  });

  it('rejects non-numeric or wrong-length input', () => {
    const secret = base32Encode(RFC_SECRET);
    expect(verifyTotp(secret, 'abcdef', 59_000)).toBe(false);
    expect(verifyTotp(secret, '12345', 59_000)).toBe(false);
  });
});

describe('MFA secret encryption', () => {
  it('encrypts at rest and decrypts back', () => {
    process.env.MFA_ENCRYPTION_KEY = 'unit-test-key-unit-test-key-unit-test-key';
    const enc = encryptSecret('JBSWY3DPEHPK3PXP');
    expect(enc).not.toContain('JBSWY3DPEHPK3PXP');
    expect(decryptSecret(enc)).toBe('JBSWY3DPEHPK3PXP');
  });
});