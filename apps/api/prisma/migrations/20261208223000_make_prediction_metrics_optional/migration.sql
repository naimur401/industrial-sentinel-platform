ALTER TABLE "predictions"
ALTER COLUMN "failure_probability" DROP NOT NULL,
ALTER COLUMN "confidence" DROP NOT NULL;
