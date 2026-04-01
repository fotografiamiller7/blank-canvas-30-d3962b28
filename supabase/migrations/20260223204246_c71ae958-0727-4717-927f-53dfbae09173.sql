
-- Função que verifica se o usuário já tem uma key de teste ativa
CREATE OR REPLACE FUNCTION check_test_key_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'test' THEN
    IF EXISTS (
      SELECT 1 FROM keys 
      WHERE user_id = NEW.user_id 
        AND type = 'test' 
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'User already has a test key';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger que executa antes de cada INSERT
CREATE TRIGGER enforce_test_key_limit
  BEFORE INSERT ON keys
  FOR EACH ROW
  EXECUTE FUNCTION check_test_key_limit();

-- Limpar a key duplicada
DELETE FROM keys 
WHERE id = 'a9d5cebe-7c1d-48ea-9dbd-523f087329a9';
