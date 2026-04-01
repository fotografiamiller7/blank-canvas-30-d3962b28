-- Create storage bucket for support attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('support-attachments', 'support-attachments', true);

-- Users can upload to support-attachments bucket
CREATE POLICY "Users can upload support attachments"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'support-attachments'
  AND auth.role() = 'authenticated'
);

-- Public read for support attachments
CREATE POLICY "Public read support attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'support-attachments');

-- Add attachment columns to support_messages
ALTER TABLE public.support_messages
  ADD COLUMN attachment_url text DEFAULT NULL,
  ADD COLUMN attachment_type text DEFAULT NULL,
  ADD COLUMN attachment_name text DEFAULT NULL;