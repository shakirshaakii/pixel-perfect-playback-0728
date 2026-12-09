CREATE POLICY "Managers read business docs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'business-docs' AND public.is_studio_manager(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Managers add business docs" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'business-docs' AND public.is_studio_manager(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Managers change business docs" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'business-docs' AND public.is_studio_manager(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Managers remove business docs" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'business-docs' AND public.is_studio_manager(((storage.foldername(name))[1])::uuid));