-- Reserve admin001 for the real CRM Super Admin, never for Pakhi HR.
-- Do not change passwords or reassign an unrelated employee's login ID.
DO $$
DECLARE
  super_user_id uuid;
  super_count integer;
  current_owner uuid;
  pakhi_role text;
BEGIN
  SELECT count(*), (array_agg(u.id ORDER BY u.id))[1]
    INTO super_count, super_user_id
  FROM users u
  JOIN roles r ON r.id = u.role_id
  JOIN employees e ON e.user_id = u.id
  WHERE u.user_type = 'crm' AND r.name = 'admin'
    AND lower(btrim(concat_ws(' ', u.first_name, u.last_name))) = 'super admin';

  IF super_count <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one CRM Super Admin, found %. No employee IDs were changed.', super_count;
  END IF;

  SELECT user_id INTO current_owner FROM employees WHERE employee_code = 'admin001';
  IF current_owner IS NOT NULL AND current_owner <> super_user_id THEN
    SELECT r.name INTO pakhi_role FROM users u JOIN roles r ON r.id = u.role_id
    WHERE u.id = current_owner
      AND lower(btrim(concat_ws(' ', u.first_name, u.last_name))) = 'pakhi hr';
    IF pakhi_role IS DISTINCT FROM 'hr' THEN
      RAISE EXCEPTION 'admin001 belongs to a different employee. No employee IDs were changed.';
    END IF;
    UPDATE employees
    SET employee_code = 'HR-' || replace(current_owner::text, '-', '')
    WHERE user_id = current_owner;
  END IF;

  UPDATE employees SET employee_code = 'admin001' WHERE user_id = super_user_id;
END $$;
