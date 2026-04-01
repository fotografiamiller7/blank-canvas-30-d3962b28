
-- Create storage bucket for extension files
INSERT INTO storage.buckets (id, name, public)
VALUES ('extensions', 'extensions', true)
ON CONFLICT (id) DO NOTHING;

-- Allow admins to upload/update/delete files
CREATE POLICY "Admins can upload extensions"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'extensions' AND
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Admins can update extensions"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'extensions' AND
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Admins can delete extensions"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'extensions' AND
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Allow anyone authenticated to download
CREATE POLICY "Authenticated users can download extensions"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'extensions');
