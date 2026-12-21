INSERT INTO "permissions" ("id", "resource", "action")
VALUES
  (gen_random_uuid(), 'model', 'read'),
  (gen_random_uuid(), 'model', 'create'),
  (gen_random_uuid(), 'model', 'update'),
  (gen_random_uuid(), 'infrastructure', 'read'),
  (gen_random_uuid(), 'infrastructure', 'create')
ON CONFLICT ("resource", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT role_row."id", permission_row."id"
FROM "roles" AS role_row
JOIN "permissions" AS permission_row
  ON (permission_row."resource", permission_row."action") IN (
    ('model', 'read'),
    ('model', 'create'),
    ('model', 'update'),
    ('infrastructure', 'read'),
    ('infrastructure', 'create')
  )
WHERE role_row."is_system" = TRUE
ON CONFLICT ("role_id", "permission_id") DO NOTHING;