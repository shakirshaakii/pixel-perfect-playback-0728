CREATE TYPE public.studio_role AS ENUM ('owner', 'admin', 'member');

CREATE TABLE public.studios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'My studio',
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.studio_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  studio_id uuid NOT NULL REFERENCES public.studios(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.studio_role NOT NULL DEFAULT 'member',
  display_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (studio_id, user_id)
);
CREATE INDEX studio_members_user_idx ON public.studio_members (user_id);
CREATE TABLE public.studio_records (
  studio_id uuid NOT NULL REFERENCES public.studios(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('projects','activity','media','invitations','rsvps','wishes','clients','project-events','reminders','audit-log','profile','settings','upload-queue')),
  id text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (studio_id, kind, id)
);

GRANT SELECT, UPDATE ON public.studios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.studio_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.studio_records TO authenticated;
GRANT ALL ON public.studios, public.studio_members, public.studio_records TO service_role;

ALTER TABLE public.studios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.studio_records ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_studio_member(_studio uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.studio_members WHERE studio_id = _studio AND user_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.is_studio_manager(_studio uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.studio_members WHERE studio_id = _studio AND user_id = auth.uid() AND role IN ('owner','admin'))
$$;
REVOKE EXECUTE ON FUNCTION public.is_studio_member(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_studio_manager(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_studio_member(uuid), public.is_studio_manager(uuid) TO authenticated, service_role;

CREATE POLICY "Members read their studio" ON public.studios FOR SELECT TO authenticated USING (public.is_studio_member(id));
CREATE POLICY "Managers rename their studio" ON public.studios FOR UPDATE TO authenticated USING (public.is_studio_manager(id)) WITH CHECK (public.is_studio_manager(id));

CREATE POLICY "Members read their team" ON public.studio_members FOR SELECT TO authenticated USING (public.is_studio_member(studio_id));
CREATE POLICY "Managers add members" ON public.studio_members FOR INSERT TO authenticated WITH CHECK (public.is_studio_manager(studio_id));
CREATE POLICY "Managers change members" ON public.studio_members FOR UPDATE TO authenticated USING (public.is_studio_manager(studio_id)) WITH CHECK (public.is_studio_manager(studio_id));
CREATE POLICY "Managers remove members" ON public.studio_members FOR DELETE TO authenticated USING (public.is_studio_manager(studio_id));

CREATE POLICY "Members read studio records" ON public.studio_records FOR SELECT TO authenticated USING (public.is_studio_member(studio_id));
CREATE POLICY "Members add studio records" ON public.studio_records FOR INSERT TO authenticated WITH CHECK (public.is_studio_member(studio_id));
CREATE POLICY "Members change studio records" ON public.studio_records FOR UPDATE TO authenticated USING (public.is_studio_member(studio_id) AND kind <> 'audit-log') WITH CHECK (public.is_studio_member(studio_id) AND kind <> 'audit-log');
CREATE POLICY "Members delete studio records" ON public.studio_records FOR DELETE TO authenticated USING (public.is_studio_member(studio_id) AND kind <> 'audit-log');

CREATE OR REPLACE FUNCTION public.handle_new_user_studio()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid uuid;
DECLARE nm text := coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(coalesce(NEW.email,''), '@', 1));
BEGIN
  INSERT INTO public.studios (name, created_by) VALUES (coalesce(nullif(nm,''),'My') || '''s studio', NEW.id) RETURNING id INTO sid;
  INSERT INTO public.studio_members (studio_id, user_id, role, display_name, email) VALUES (sid, NEW.id, 'owner', coalesce(nm,''), coalesce(NEW.email,''));
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created_studio AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_studio();

CREATE POLICY "Studio members read media" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media' AND public.is_studio_member(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Studio members add media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND public.is_studio_member(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Studio members change media" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND public.is_studio_member(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Studio members delete media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND public.is_studio_member(((storage.foldername(name))[1])::uuid));