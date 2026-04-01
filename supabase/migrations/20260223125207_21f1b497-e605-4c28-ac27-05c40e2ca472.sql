
-- Update validar_licenca to return command_count and credit_limit for pack tokens
CREATE OR REPLACE FUNCTION public.validar_licenca(chave_token text, session_id text DEFAULT NULL::text)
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

  IF key_record.credit_limit IS NOT NULL AND key_record.command_count >= key_record.credit_limit THEN
    RETURN json_build_object('valida', false, 'motivo', 'creditos_esgotados');
  END IF;

  IF session_id IS NULL THEN
    new_session_id := gen_random_uuid()::text;
    UPDATE keys SET 
      use_count = use_count + 1,
      active_session_id = new_session_id,
      session_last_seen = now()
    WHERE id = key_record.id;
  ELSE
    IF key_record.active_session_id = session_id THEN
      UPDATE keys SET session_last_seen = now() WHERE id = key_record.id;
      new_session_id := session_id;
    ELSIF key_record.session_last_seen IS NOT NULL AND key_record.session_last_seen > (now() - interval '3 minutes') THEN
      RETURN json_build_object('valida', false, 'motivo', 'sessao_duplicada');
    ELSE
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
    'session_id', new_session_id,
    'command_count', key_record.command_count,
    'credit_limit', key_record.credit_limit
  );
END;
$function$;

-- Update increment_command_count to return command_count and credit_limit
CREATE OR REPLACE FUNCTION public.increment_command_count(chave_token text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  key_record RECORD;
  new_count integer;
BEGIN
  SELECT * INTO key_record FROM keys WHERE key = chave_token;
  IF NOT FOUND THEN RETURN json_build_object('success', false); END IF;
  
  new_count := key_record.command_count + 1;
  UPDATE keys SET command_count = new_count WHERE key = chave_token;
  
  IF key_record.credit_limit IS NOT NULL AND new_count >= key_record.credit_limit THEN
    RETURN json_build_object('success', true, 'credits_exhausted', true, 'command_count', new_count, 'credit_limit', key_record.credit_limit);
  END IF;
  
  RETURN json_build_object('success', true, 'credits_exhausted', false, 'command_count', new_count, 'credit_limit', key_record.credit_limit);
END;
$function$;
