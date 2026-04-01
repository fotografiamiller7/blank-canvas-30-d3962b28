-- Atualizar a função validar_licenca para 60 minutos de teste (1 hora)
-- E adicionar suporte para ler a duração das configurações se disponível futuramente
CREATE OR REPLACE FUNCTION public.validar_licenca(chave_token text, session_id text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  key_record RECORD;
  user_name text;
  user_banned boolean;
  new_session_id text;
  trial_duration interval;
BEGIN
  -- Tentar ler duração do teste das configurações, padrão 60 minutos
  SELECT (COALESCE(value, '60') || ' minutes')::interval INTO trial_duration
  FROM app_settings
  WHERE key = 'trial_duration_minutes';
  
  IF trial_duration IS NULL THEN
    trial_duration := interval '60 minutes';
  END IF;

  SELECT * INTO key_record
  FROM keys
  WHERE key = chave_token;

  IF NOT FOUND THEN
    RETURN json_build_object('valida', false);
  END IF;

  SELECT banned INTO user_banned FROM profiles WHERE id = key_record.user_id;
  IF user_banned = true THEN
    RETURN json_build_object('valida', false, 'motivo', 'usuario_banido');
  END IF;

  -- Ativar token de teste no primeiro uso (usando a duração configurada)
  IF key_record.type = 'test' AND key_record.expires_at IS NULL AND key_record.credit_limit IS NULL THEN
    UPDATE keys SET expires_at = now() + trial_duration
    WHERE id = key_record.id;
    key_record.expires_at := now() + trial_duration;
  END IF;

  IF key_record.expires_at IS NOT NULL AND key_record.expires_at < now() THEN
    RETURN json_build_object('valida', false, 'motivo', 'tempo_esgotado');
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
    'credit_limit', key_record.credit_limit,
    'expires_at', key_record.expires_at
  );
END;
$function$;

-- Adicionar configuração de duração do teste
INSERT INTO app_settings (key, value)
VALUES ('trial_duration_minutes', '60')
ON CONFLICT (key) DO UPDATE SET value = '60';

-- Adicionar colunas de rastreamento de e-mail marketing na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS affiliate_email_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS youtube_email_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS news_email_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS promo_email_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS maintenance_email_sent_at TIMESTAMP WITH TIME ZONE;
