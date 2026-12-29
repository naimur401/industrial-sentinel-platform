-- CreateTable
CREATE TABLE "system_settings" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "mfa_required" BOOLEAN NOT NULL DEFAULT false,
    "session_timeout_minutes" INTEGER NOT NULL DEFAULT 60,
    "login_rate_limit_per_minute" INTEGER NOT NULL DEFAULT 10,
    "email_notifications" BOOLEAN NOT NULL DEFAULT true,
    "incident_notifications" BOOLEAN NOT NULL DEFAULT true,
    "threat_notifications" BOOLEAN NOT NULL DEFAULT true,
    "data_retention_days" INTEGER NOT NULL DEFAULT 90,
    "log_retention_days" INTEGER NOT NULL DEFAULT 180,
    "temperature_threshold" INTEGER NOT NULL DEFAULT 85,
    "vibration_threshold" INTEGER NOT NULL DEFAULT 12,
    "pressure_threshold" INTEGER NOT NULL DEFAULT 150,
    "cpu_threshold" INTEGER NOT NULL DEFAULT 85,
    "memory_threshold" INTEGER NOT NULL DEFAULT 90,
    "disk_threshold" INTEGER NOT NULL DEFAULT 85,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_organization_id_key" ON "system_settings"("organization_id");

-- AddForeignKey
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
