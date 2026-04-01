CREATE OR REPLACE FUNCTION public.validar_licenca(chave_token text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  key_record RECORD;
  user_name text;
BEGIN
  SELECT * INTO key_record
  FROM keys
  WHERE key = chave_token;

  IF NOT FOUND THEN
    RETURN json_build_object('valida', false);
  END IF;

  IF key_record.expires_at IS NOT NULL AND key_record.expires_at < now() THEN
    RETURN json_build_object('valida', false);
  END IF;

  SELECT username INTO user_name
  FROM profiles
  WHERE id = key_record.user_id;

  RETURN json_build_object(
    'valida', true,
    'nome', COALESCE(user_name, 'Usuario'),
    'tipo', key_record.type
  );
END;
$$;