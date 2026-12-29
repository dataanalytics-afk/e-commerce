-- Permanent employee deletion is restricted to CRM administrators.
INSERT INTO permissions (name)
SELECT 'user:delete'
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE name = 'user:delete');

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name = 'admin' AND p.name = 'user:delete'
ON CONFLICT (role_id, permission_id) DO NOTHING;
