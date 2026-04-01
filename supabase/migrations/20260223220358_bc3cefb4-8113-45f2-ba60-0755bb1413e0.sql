-- Remover politica permissiva de INSERT que permite injecao de licencas
DROP POLICY IF EXISTS "Users can insert own keys" ON keys;