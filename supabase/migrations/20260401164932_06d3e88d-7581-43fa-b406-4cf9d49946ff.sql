-- Create storage bucket for reseller logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('reseller-logos', 'reseller-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload their own logo
CREATE POLICY "Users can upload their own logo"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'reseller-logos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to update their own logo
CREATE POLICY "Users can update their own logo"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'reseller-logos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to delete their own logo
CREATE POLICY "Users can delete their own logo"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'reseller-logos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow public read access to logos
CREATE POLICY "Public can read reseller logos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'reseller-logos');