-- Replace only generated legacy IDs for CRM administrators. Explicitly assigned
-- employee IDs are preserved; existing ADMIN-NNN IDs reserve their numbers.
WITH reserved AS (
  SELECT COALESCE(MAX(substring(employee_code FROM 7)::integer), 0) AS last_number
  FROM employees
  WHERE employee_code ~ '^ADMIN-[0-9]{1,6}$'
), ranked AS (
  SELECT e.id, row_number() OVER (ORDER BY e.user_id) AS sequence
  FROM employees e
  JOIN users u ON u.id = e.user_id
  JOIN roles r ON r.id = u.role_id
  WHERE u.user_type = 'crm'
    AND r.name = 'admin'
    AND e.employee_code = 'legacy-' || replace(u.id::text, '-', '')
)
UPDATE employees e
SET employee_code = 'ADMIN-' || lpad((reserved.last_number + ranked.sequence)::text, 3, '0')
FROM ranked CROSS JOIN reserved
WHERE e.id = ranked.id;
