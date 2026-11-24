-- Grant existing admin roles access to edit MIS settings.
INSERT INTO "permissions" ("name")
SELECT 'mis:settings'
WHERE NOT EXISTS (SELECT 1 FROM "permissions" WHERE "name" = 'mis:settings');

INSERT INTO "roles_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p ON p."name" = 'mis:settings'
WHERE r."name" = 'admin'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
