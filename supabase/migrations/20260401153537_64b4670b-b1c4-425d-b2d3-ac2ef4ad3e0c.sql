-- Adiciona as colunas se não existirem
ALTER TABLE public.keys 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS customer_name TEXT;

-- Garante que RLS está ativado
ALTER TABLE public.keys ENABLE ROW LEVEL SECURITY;

-- Adiciona política para permitir atualização das próprias chaves
-- Verificamos se a política já existe antes de criar
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'keys' AND policyname = 'Users can update own keys'
    ) THEN
        CREATE POLICY "Users can update own keys" 
        ON public.keys 
        FOR UPDATE 
        USING (auth.uid() = user_id)
        WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;