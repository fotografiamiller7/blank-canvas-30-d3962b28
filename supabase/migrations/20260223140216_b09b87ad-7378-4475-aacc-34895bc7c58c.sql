
-- Create extension-uploads bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('extension-uploads', 'extension-uploads', true);

-- Allow anyone to read (public bucket)
CREATE POLICY "Public read extension uploads"
ON storage.objects FOR SELECT
USING (bucket_id = 'extension-uploads');

-- Allow service_role inserts (edge function uses service_role)
CREATE POLICY "Service role can upload extension images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'extension-uploads');
