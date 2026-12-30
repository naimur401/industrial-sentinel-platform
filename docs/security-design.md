# Security Design

## Authentication
- Password hashing: bcrypt (10 rounds)
- JWT access token + refresh token lifecycle
- MFA/TOTP (QR code setup + recovery codes)
- Login rate limiting: 10/min
- Session revocation

## Authorization
- RBAC (8 roles)
- Organization/facility data isolation
- API-level permission checks (`PermissionsGuard`)
- Privileged action logging

## Zero Trust Risk Engine
| Risk Score | Decision |
|---|---|
| 0-29 | Allow |
| 30-59 | Limited access / MFA |
| 60-79 | Require additional verification |
| 80-100 | Deny |

## Audit Integrity
- Hash-chain audit log (`previous_hash` + `entry_hash`)
- Integrity verification: `POST /audit-logs/verify`
- Tampering detection alerts

## Network Security
- TON_IoT dataset for IDS training
- XSS sanitization on asset inputs
- SQL injection protection (Prisma parameterized queries)
- IDOR protection (org-scoped queries)

## Standards Referenced
- OWASP Top 10 / ASVS
- NIST Cybersecurity Framework 2.0
- NIST SP 800-207 (Zero Trust)
- IEC 62443 (industrial control systems)
- ISO/IEC 27001