ALTER TABLE "users"
  ADD COLUMN "mfa_secret" TEXT,
  ADD COLUMN "mfa_failed_attempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "mfa_locked_until" TIMESTAMP(3),
  ADD COLUMN "mfa_recovery_codes" TEXT[] DEFAULT ARRAY[]::TEXT[];