-- Existing staff administrators become CRM employees in 0025. Retain a separate
-- web administrator identity for storefront administration without sharing a login.
DO $$
DECLARE existing_admin record;
BEGIN
  FOR existing_admin IN
    SELECT u.* FROM users u JOIN roles r ON r.id = u.role_id
    WHERE u.user_type = 'crm' AND r.name = 'admin' AND u.email IS NOT NULL
  LOOP
    UPDATE users SET email = NULL WHERE id = existing_admin.id;
    INSERT INTO users (first_name, last_name, email, phone, role_id, password_hash, user_type)
    VALUES (existing_admin.first_name, existing_admin.last_name, existing_admin.email,
      'w' || left(replace(existing_admin.id::text, '-', ''), 19),
      existing_admin.role_id, existing_admin.password_hash, 'web');
  END LOOP;
END $$;
