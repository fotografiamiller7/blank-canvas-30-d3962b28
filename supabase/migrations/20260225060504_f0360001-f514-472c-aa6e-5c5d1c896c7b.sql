
-- Tornar o bucket extensions público novamente (para os .rar serem acessíveis)
UPDATE storage.buckets SET public = true WHERE id = 'extensions';

-- Remover política genérica de admin
DROP POLICY IF EXISTS "Admin can manage extension files" ON storage.objects;

-- Leitura pública EXCETO extensao-core.js
CREATE POLICY "Public read except core"
ON storage.objects FOR SELECT
USING (bucket_id = 'extensions' AND name != 'extensao-core.js');

-- Admins podem gerenciar todos os arquivos do bucket
CREATE POLICY "Admins manage extensions bucket"
ON storage.objects FOR ALL
USING (bucket_id = 'extensions' AND has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'extensions' AND has_role(auth.uid(), 'admin'::app_role));
