ALTER TYPE public.studio_role ADD VALUE IF NOT EXISTS 'manager';
ALTER TYPE public.studio_role ADD VALUE IF NOT EXISTS 'photographer';
ALTER TYPE public.studio_role ADD VALUE IF NOT EXISTS 'editor';

CREATE OR REPLACE FUNCTION public.is_studio_manager(_studio uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.studio_members WHERE studio_id = _studio AND user_id = auth.uid() AND role::text IN ('owner','admin','manager'))
$$;

CREATE OR REPLACE FUNCTION public.studio_role_of(_studio uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.studio_members WHERE studio_id = _studio AND user_id = auth.uid() ORDER BY created_at LIMIT 1
$$;

-- Kinds of studio_records that hold client, sales or money details: owners and managers only.
CREATE OR REPLACE FUNCTION public.is_business_private_kind(_kind text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$
  SELECT _kind IN ('clients','enquiries','follow-ups','business-settings','audit-log')
$$;

CREATE OR REPLACE FUNCTION public.can_access_studio_record(_studio uuid, _kind text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT CASE WHEN public.is_business_private_kind(_kind) THEN public.is_studio_manager(_studio) ELSE public.is_studio_member(_studio) END
$$;

REVOKE EXECUTE ON FUNCTION public.studio_role_of(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.studio_role_of(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.can_access_studio_record(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_access_studio_record(uuid, text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Members read studio records" ON public.studio_records;
DROP POLICY IF EXISTS "Members add studio records" ON public.studio_records;
DROP POLICY IF EXISTS "Members change studio records" ON public.studio_records;
DROP POLICY IF EXISTS "Members delete studio records" ON public.studio_records;

CREATE POLICY "Members read studio records" ON public.studio_records FOR SELECT TO authenticated
  USING (public.can_access_studio_record(studio_id, kind));
CREATE POLICY "Members add studio records" ON public.studio_records FOR INSERT TO authenticated
  WITH CHECK (public.can_access_studio_record(studio_id, kind));
CREATE POLICY "Members change studio records" ON public.studio_records FOR UPDATE TO authenticated
  USING (public.can_access_studio_record(studio_id, kind) AND kind <> 'audit-log')
  WITH CHECK (public.can_access_studio_record(studio_id, kind) AND kind <> 'audit-log');
CREATE POLICY "Members delete studio records" ON public.studio_records FOR DELETE TO authenticated
  USING (public.can_access_studio_record(studio_id, kind) AND kind <> 'audit-log');