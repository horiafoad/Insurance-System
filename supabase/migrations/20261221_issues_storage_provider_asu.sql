-- السماح بمزوّد التخزين ASU (خادم القسم) في كل جداول الملفات.
-- القيود القديمة كانت تسمح بـ supabase و r2 فقط، فكان رفع الملفات يفشل
-- بعد نجاح رفع الملف فعليًا.

DO $$
DECLARE
  constraint_row record;
BEGIN
  FOR constraint_row IN
    SELECT c.oid, c.conname, n.nspname, t.relname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%storage_provider%'
      AND pg_get_constraintdef(c.oid) NOT ILIKE '%''asu''%'
  LOOP
    EXECUTE format(
      'ALTER TABLE %I.%I DROP CONSTRAINT %I',
      constraint_row.nspname, constraint_row.relname, constraint_row.conname
    );
    EXECUTE format(
      'ALTER TABLE %I.%I ADD CONSTRAINT %I CHECK (storage_provider IS NULL OR storage_provider IN (''supabase'', ''r2'', ''asu'', ''local''))',
      constraint_row.nspname, constraint_row.relname, constraint_row.conname
    );
  END LOOP;
END $$;
