-- Employee identity and profile are owned by the CRM; user columns remain
-- temporarily for existing foreign keys and legacy reporting queries.
ALTER TABLE employees ADD COLUMN first_name varchar(100);
ALTER TABLE employees ADD COLUMN last_name varchar(100);
ALTER TABLE employees ADD COLUMN phone varchar(20);
UPDATE employees e SET first_name = u.first_name, last_name = u.last_name, phone = u.phone
FROM users u WHERE u.id = e.user_id;
ALTER TABLE employees ALTER COLUMN first_name SET NOT NULL;
ALTER TABLE employees ALTER COLUMN phone SET NOT NULL;
