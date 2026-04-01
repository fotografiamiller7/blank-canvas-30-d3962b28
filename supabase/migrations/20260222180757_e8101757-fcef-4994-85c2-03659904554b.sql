
ALTER TABLE keys ADD COLUMN command_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION increment_command_count(chave_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE keys SET command_count = command_count + 1 WHERE key = chave_token;
END;
$$;
