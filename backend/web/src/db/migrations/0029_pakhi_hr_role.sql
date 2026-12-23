-- Pakhi HR is an HR employee, not a CRM administrator. Require one exact
-- CRM name match rather than guessing based on an employee code or email.
DO $$
DECLARE
  target_user_id uuid;
  matched_count integer;
  hr_role_id uuid;
BEGIN
  SELECT count(*), (array_agg(u.id ORDER BY u.id))[1] INTO matched_count, target_user_id
  FROM users u
  WHERE u.user_type = 'crm'
    AND lower(btrim(concat_ws(' ', u.first_name, u.last_name))) = 'pakhi hr';

  IF matched_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one CRM employee named Pakhi HR, found %. No roles were changed.', matched_count;
  END IF;

  INSERT INTO roles (name) VALUES ('hr') ON CONFLICT (name) DO NOTHING;
  SELECT id INTO hr_role_id FROM roles WHERE name = 'hr';

  -- Same HR permissions as the seed; safe when the seed has not run yet.
  INSERT INTO permissions (name)
  SELECT required.name
  FROM (VALUES ('user:create'), ('user:read'), ('user:update'), ('mis:read'),
               ('attendance:update'), ('expense:update'), ('mis:approve'), ('sales:read')) AS required(name)
  WHERE NOT EXISTS (SELECT 1 FROM permissions p WHERE p.name = required.name);

  INSERT INTO roles_permissions (role_id, permission_id)
  SELECT hr_role_id, p.id FROM permissions p
  WHERE p.name IN ('user:create', 'user:read', 'user:update', 'mis:read',
                   'attendance:update', 'expense:update', 'mis:approve', 'sales:read')
  ON CONFLICT (role_id, permission_id) DO NOTHING;

  UPDATE users SET role_id = hr_role_id, updated_at = now()
  WHERE id = target_user_id AND role_id IS DISTINCT FROM hr_role_id;

  -- Require sign-in again to pick up the new role in both active clients.
  DELETE FROM refresh_tokens WHERE user_id = target_user_id;
END $$;
