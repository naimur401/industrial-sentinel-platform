INSERT INTO "permissions" ("id", "resource", "action")
VALUES
  (gen_random_uuid(), 'maintenance', 'read'),
  (gen_random_uuid(), 'maintenance', 'create'),
  (gen_random_uuid(), 'maintenance', 'update'),
  (gen_random_uuid(), 'notification', 'read'),
  (gen_random_uuid(), 'notification', 'create'),
  (gen_random_uuid(), 'notification', 'update'),
  (gen_random_uuid(), 'report', 'read')
ON CONFLICT ("resource", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT role_row."id", permission_row."id"
FROM "roles" AS role_row
JOIN "permissions" AS permission_row
  ON (permission_row."resource", permission_row."action") IN (
    ('maintenance', 'read'),
    ('maintenance', 'create'),
    ('maintenance', 'update'),
    ('notification', 'read'),
    ('notification', 'create'),
    ('notification', 'update'),
    ('report', 'read')
  )
WHERE role_row."is_system" = TRUE
ON CONFLICT ("role_id", "permission_id") DO NOTHING;