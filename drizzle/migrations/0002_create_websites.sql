CREATE TABLE public.websites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL DEFAULT '',
  template_id text NOT NULL,
  category text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  custom_accent text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  slug text UNIQUE CHECK (slug IS NULL OR slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  published_snapshot jsonb,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX websites_user_idx ON public.websites (user_id, updated_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.websites TO authenticated;
GRANT ALL ON public.websites TO service_role;

ALTER TABLE public.websites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read their websites" ON public.websites FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Owners add websites" ON public.websites FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners change their websites" ON public.websites FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners delete their websites" ON public.websites FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.websites_touch()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  NEW.created_at := OLD.created_at;
  NEW.user_id := OLD.user_id;
  RETURN NEW;
END $$;
CREATE TRIGGER websites_touch BEFORE UPDATE ON public.websites FOR EACH ROW EXECUTE FUNCTION public.websites_touch();