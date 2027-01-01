-- Accounts reviews customer call logs and product names, but cannot edit customer records.
INSERT INTO roles (name) VALUES ('accountant') ON CONFLICT (name) DO NOTHING;

INSERT INTO roles_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name = 'accountant' AND p.name IN ('customer:read', 'crm_product:read')
ON CONFLICT (role_id, permission_id) DO NOTHING;
