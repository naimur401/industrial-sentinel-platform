INSERT INTO "permissions" ("id", "resource", "action")
VALUES
  (gen_random_uuid(), 'ai', 'read'),
  (gen_random_uuid(), 'ai', 'create'),
  (gen_random_uuid(), 'analytics', 'read'),
  (gen_random_uuid(), 'asset', 'read'),
  (gen_random_uuid(), 'asset', 'create'),
  (gen_random_uuid(), 'asset', 'update'),
  (gen_random_uuid(), 'asset', 'delete'),
  (gen_random_uuid(), 'facility', 'read'),
  (gen_random_uuid(), 'facility', 'create'),
  (gen_random_uuid(), 'incident', 'read'),
  (gen_random_uuid(), 'incident', 'create'),
  (gen_random_uuid(), 'incident', 'update'),
  (gen_random_uuid(), 'security', 'read'),
  (gen_random_uuid(), 'security', 'update'),
  (gen_random_uuid(), 'sensor', 'read'),
  (gen_random_uuid(), 'sensor', 'create'),
  (gen_random_uuid(), 'user', 'read'),
  (gen_random_uuid(), 'user', 'create'),
  (gen_random_uuid(), 'user', 'update')
ON CONFLICT ("resource", "action") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT role_row."id", permission_row."id"
FROM "roles" AS role_row
JOIN "permissions" AS permission_row
  ON (permission_row."resource", permission_row."action") IN (
      ('ai', 'read'),
      ('ai', 'create'),
      ('analytics', 'read'),
    ('asset', 'read'),
    ('asset', 'create'),
    ('asset', 'update'),
    ('asset', 'delete'),
    ('facility', 'read'),
    ('facility', 'create'),
    ('incident', 'read'),
    ('incident', 'create'),
    ('incident', 'update'),
    ('security', 'read'),
    ('security', 'update'),
    ('sensor', 'read'),
    ('sensor', 'create'),
    ('user', 'read'),
    ('user', 'create'),
    ('user', 'update')
  )
WHERE role_row."is_system" = TRUE
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
