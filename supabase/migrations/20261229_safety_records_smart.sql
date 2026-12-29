ALTER TABLE public.safety_records
  ADD COLUMN IF NOT EXISTS sector text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS site_name text NOT NULL DEFAULT 'القسطل',
  ADD COLUMN IF NOT EXISTS record_type text NOT NULL DEFAULT 'hazard',
  ADD COLUMN IF NOT EXISTS risk_score integer,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS assigned_to text,
  ADD COLUMN IF NOT EXISTS closed_at timestamptz,
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_safety_records_workspace_sector
  ON public.safety_records (workspace_id, sector, status);

CREATE INDEX IF NOT EXISTS idx_safety_records_due_date
  ON public.safety_records (due_date)
  WHERE status <> 'مغلق';

CREATE OR REPLACE FUNCTION public.fn_safety_records_smart_defaults()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_likelihood int := COALESCE((NEW.metadata->>'likelihood')::int, 3);
  v_impact int := COALESCE((NEW.metadata->>'impact')::int, 3);
BEGIN
  IF NEW.risk_score IS NULL THEN
    NEW.risk_score := LEAST(25, GREATEST(1, v_likelihood * v_impact));
  END IF;

  IF NEW.due_date IS NULL THEN
    NEW.due_date := CASE NEW.severity
      WHEN 'عالي' THEN (CURRENT_DATE + INTERVAL '2 days')::date
      WHEN 'متوسط' THEN (CURRENT_DATE + INTERVAL '7 days')::date
      ELSE (CURRENT_DATE + INTERVAL '14 days')::date
    END;
  END IF;

  IF NEW.status = 'مغلق' AND NEW.closed_at IS NULL THEN
    NEW.closed_at := now();
  ELSIF NEW.status <> 'مغلق' THEN
    NEW.closed_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_safety_records_smart_defaults ON public.safety_records;
CREATE TRIGGER trg_safety_records_smart_defaults
BEFORE INSERT OR UPDATE ON public.safety_records
FOR EACH ROW
EXECUTE FUNCTION public.fn_safety_records_smart_defaults();

ALTER TABLE public.safety_records
  DROP CONSTRAINT IF EXISTS chk_safety_records_closure_proof;

ALTER TABLE public.safety_records
  ADD CONSTRAINT chk_safety_records_closure_proof
  CHECK (
    status <> 'مغلق'
    OR jsonb_array_length(COALESCE(attachments, '[]'::jsonb)) > 0
    OR length(trim(COALESCE(metadata->>'closure_note', ''))) > 0
  ) NOT VALID;
