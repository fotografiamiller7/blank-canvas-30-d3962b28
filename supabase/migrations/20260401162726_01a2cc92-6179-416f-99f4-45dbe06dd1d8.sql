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
  v_customization RECORD;
  v_has_branding boolean := false;
BEGIN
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

  -- Fetch reseller customization if exists for the key owner
  SELECT rc.extension_name, rc.support_url, rc.support_email, rc.support_whatsapp,
         rc.welcome_message, rc.footer_text, rc.primary_color, rc.custom_logo_url
  INTO v_customization
  FROM reseller_customizations rc
  JOIN reseller_subscriptions rs ON rs.user_id = rc.user_id
  WHERE rc.user_id = key_record.user_id
    AND rs.status = 'active'
    AND rs.expires_at > now();

  IF FOUND THEN
    v_has_branding := true;
  END IF;

  IF v_has_branding THEN
    RETURN json_build_object(
      'valida', true,
      'nome', COALESCE(key_record.customer_name, user_name, 'Usuario'),
      'tipo', key_record.type,
      'session_id', new_session_id,
      'command_count', key_record.command_count,
      'credit_limit', key_record.credit_limit,
      'expires_at', key_record.expires_at,
      'branding', json_build_object(
        'extension_name', COALESCE(v_customization.extension_name, 'Nexxus PRO'),
        'support_url', v_customization.support_url,
        'support_email', v_customization.support_email,
        'support_whatsapp', v_customization.support_whatsapp,
        'welcome_message', v_customization.welcome_message,
        'footer_text', v_customization.footer_text,
        'primary_color', COALESCE(v_customization.primary_color, '#6366f1'),
        'custom_logo_url', v_customization.custom_logo_url
      )
    );
  END IF;

  RETURN json_build_object(
    'valida', true,
    'nome', COALESCE(key_record.customer_name, user_name, 'Usuario'),
    'tipo', key_record.type,
    'session_id', new_session_id,
    'command_count', key_record.command_count,
    'credit_limit', key_record.credit_limit,
    'expires_at', key_record.expires_at
  );
END;
$function$;