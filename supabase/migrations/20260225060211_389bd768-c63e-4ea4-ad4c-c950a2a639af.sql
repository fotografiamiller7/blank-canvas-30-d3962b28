
-- Criar bucket dedicado para distribuição de arquivos da extensão (.rar, .zip)
INSERT INTO storage.buckets (id, name, public) VALUES ('extension-dist', 'extension-dist', true)
ON CONFLICT (id) DO NOTHING;

-- Política de leitura pública
CREATE POLICY "Public read access for extension-dist"
ON storage.objects FOR SELECT
USING (bucket_id = 'extension-dist');

-- Apenas admins podem fazer upload/delete
CREATE POLICY "Admins can manage extension-dist files"
ON storage.objects FOR ALL
USING (bucket_id = 'extension-dist' AND has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (bucket_id = 'extension-dist' AND has_role(auth.uid(), 'admin'::app_role));
