
-- Add session columns to keys table
ALTER TABLE keys ADD COLUMN active_session_id text;
ALTER TABLE keys ADD COLUMN session_last_seen timestamptz;

-- Update validar_licenca with session logic
CREATE OR REPLACE FUNCTION public.validar_licenca(chave_token text, session_id text DEFAULT NULL)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  key_record RECORD;
  user_name text;
  new_session_id text;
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

  -- Session logic
  IF session_id IS NULL THEN
    -- Login inicial: gerar nova sessão
    new_session_id := gen_random_uuid()::text;
    UPDATE keys SET 
      use_count = use_count + 1,
      active_session_id = new_session_id,
      session_last_seen = now()
    WHERE id = key_record.id;
  ELSE
    -- Heartbeat ou validação
    IF key_record.active_session_id = session_id THEN
      -- Mesma sessão: renovar
      UPDATE keys SET session_last_seen = now() WHERE id = key_record.id;
      new_session_id := session_id;
    ELSIF key_record.session_last_seen IS NOT NULL AND key_record.session_last_seen > (now() - interval '3 minutes') THEN
      -- Outra sessão ativa recente: rejeitar
      RETURN json_build_object('valida', false, 'motivo', 'sessao_duplicada');
    ELSE
      -- Sessão anterior morta (>3min): assumir
      new_session_id := gen_random_uuid()::text;
      UPDATE keys SET 
        use_count = use_count + 1,
        active_session_id = new_session_id,
        session_last_seen = now()
      WHERE id = key_record.id;
    END IF;
  END IF;

  SELECT username INTO user_name
  FROM profiles
  WHERE id = key_record.user_id;

  RETURN json_build_object(
    'valida', true,
    'nome', COALESCE(user_name, 'Usuario'),
    'tipo', key_record.type,
    'session_id', new_session_id
  );
END;
$function$;
