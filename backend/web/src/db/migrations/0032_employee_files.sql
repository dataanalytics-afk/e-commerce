CREATE TABLE employee_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  kind varchar(16) NOT NULL CHECK (kind IN ('photo', 'document')),
  filename varchar(160) NOT NULL,
  mime_type varchar(32) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  contents bytea NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  uploaded_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX employee_files_employee_id_idx ON employee_files (employee_id);
CREATE UNIQUE INDEX employee_files_one_photo_idx ON employee_files (employee_id) WHERE kind = 'photo';
