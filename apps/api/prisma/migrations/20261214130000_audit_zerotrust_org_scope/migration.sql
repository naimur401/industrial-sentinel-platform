-- Scope audit logs, access policies, access decisions and devices to an organization.
ALTER TABLE "audit_logs" ADD COLUMN "organization_id" UUID;
UPDATE "audit_logs" a SET "organization_id" = u."organization_id" FROM "users" u WHERE a."user_id" = u."id";
CREATE INDEX "audit_logs_organization_id_idx" ON "audit_logs"("organization_id");

-- Policies had no owner; assign existing ones to the oldest organization.
ALTER TABLE "access_policies" ADD COLUMN "organization_id" UUID;
UPDATE "access_policies" SET "organization_id" = (SELECT "id" FROM "organizations" ORDER BY "created_at" LIMIT 1);
CREATE INDEX "access_policies_organization_id_idx" ON "access_policies"("organization_id");

ALTER TABLE "access_decisions" ADD COLUMN "organization_id" UUID;
UPDATE "access_decisions" d SET "organization_id" = u."organization_id" FROM "users" u WHERE d."user_id" = u."id";
CREATE INDEX "access_decisions_organization_id_idx" ON "access_decisions"("organization_id");

ALTER TABLE "devices" ADD COLUMN "organization_id" UUID;
UPDATE "devices" d SET "organization_id" = u."organization_id" FROM "users" u WHERE d."user_id" = u."id";
CREATE INDEX "devices_organization_id_idx" ON "devices"("organization_id");

-- New permissions for the audit and zero-trust controllers.
INSERT INTO "permissions" ("id", "resource", "action")
VALUES
  (gen_random_uuid(), 'audit', 'read'),
  (gen_random_uuid(), 'audit', 'create'),
  (gen_random_uuid(), 'zero-trust', 'read'),
  (gen_random_uuid(), 'zero-trust', 'create'),
  (gen_random_uuid(), 'zero-trust', 'update')
ON CONFLICT ("resource", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT role_row."id", permission_row."id"
FROM "roles" AS role_row
JOIN "permissions" AS permission_row
  ON (permission_row."resource", permission_row."action") IN (
    ('audit', 'read'),
    ('audit', 'create'),
    ('zero-trust', 'read'),
    ('zero-trust', 'create'),
    ('zero-trust', 'update')
  )
WHERE role_row."is_system" = TRUE
ON CONFLICT ("role_id", "permission_id") DO NOTHING;