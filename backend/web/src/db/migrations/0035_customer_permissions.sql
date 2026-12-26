-- CRM customer permissions are separate from web customer role access.
INSERT INTO "permissions" ("name")
SELECT permission_name
FROM (VALUES ('customer:read'), ('customer:create'), ('customer:update')) AS requested(permission_name)
WHERE NOT EXISTS (
  SELECT 1 FROM "permissions" p WHERE p."name" = requested.permission_name
);

INSERT INTO "roles_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" = 'admin'
  AND p."name" IN ('customer:read', 'customer:create', 'customer:update')
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
