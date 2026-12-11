ALTER TABLE "threat_events"
ADD COLUMN "organization_id" UUID;

CREATE INDEX "threat_events_organization_id_idx"
ON "threat_events"("organization_id");

ALTER TABLE "threat_events"
ADD CONSTRAINT "threat_events_organization_id_fkey"
FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
