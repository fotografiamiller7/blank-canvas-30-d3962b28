
-- Tornar o bucket extensions privado
UPDATE storage.buckets SET public = false WHERE id = 'extensions';

-- Remover políticas públicas existentes no bucket extensions
DROP POLICY IF EXISTS "Public read access for extensions" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access on extensions" ON storage.objects;

-- Política para admin fazer upload via service_role (o service_role bypassa RLS, mas mantemos para clareza)
CREATE POLICY "Admin can manage extension files"
ON storage.objects
FOR ALL
USING (bucket_id = 'extensions' AND has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'extensions' AND has_role(auth.uid(), 'admin'::app_role));
