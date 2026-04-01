
-- 1. Update handle_new_user: create test token with expires_at = NULL
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_code text;
  ref_code text;
  test_token text;
  referrer_id uuid;
  reward_token text;
  fp text;
  fp_exists boolean;
  is_suspicious boolean := false;
  email_domain text;
  domain_blocked boolean := false;
  allowed_domains text[] := ARRAY['gmail.com', 'hotmail.com', 'icloud.com'];
BEGIN
  LOOP
    new_code := generate_affiliate_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = new_code);
  END LOOP;

  ref_code := NEW.raw_user_meta_data->>'referred_by';
  fp := NEW.raw_user_meta_data->>'device_fingerprint';

  email_domain := lower(split_part(NEW.email, '@', 2));
  
  IF email_domain != ALL(allowed_domains) THEN
    is_suspicious := true;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.blocked_email_domains WHERE domain = email_domain
  ) INTO domain_blocked;

  IF domain_blocked THEN
    is_suspicious := true;
  END IF;

  IF ref_code IS NOT NULL THEN
    SELECT id INTO referrer_id FROM public.profiles WHERE affiliate_code = ref_code;
    IF referrer_id IS NULL THEN
      ref_code := NULL;
    END IF;
  END IF;

  IF fp IS NOT NULL AND fp != '' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.device_registrations WHERE device_fingerprint = fp
    ) INTO fp_exists;
    
    IF fp_exists THEN
      is_suspicious := true;
    END IF;
  END IF;

  INSERT INTO public.device_registrations (user_id, device_fingerprint, suspicious)
  VALUES (NEW.id, fp, is_suspicious);

  INSERT INTO public.profiles (id, username, phone, phone_verified, phone_verified_at, affiliate_code, referred_by, reward_blocked, full_name, cpf)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'username',
    NEW.raw_user_meta_data->>'phone',
    true,
    now(),
    new_code,
    ref_code,
    is_suspicious,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'cpf'
  );

  -- Auto-create test token with NO expiration (timer starts on first use)
  test_token := generate_token_string('TESTE');
  INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
  VALUES (NEW.id, test_token, 'test', NULL, NULL);

  IF referrer_id IS NOT NULL AND NOT is_suspicious THEN
    reward_token := generate_token_string('PAKC');
    INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
    VALUES (referrer_id, reward_token, 'pack', 100, NULL);
  END IF;

  RETURN NEW;
END;
$function$;

-- 2. Update validar_licenca: activate timer on first use for test tokens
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
  activated_expires_at timestamptz;
BEGIN
  SELECT * INTO key_record
  FROM keys
  WHERE key = chave_token;

  IF NOT FOUND THEN
    RETURN json_build_object('valida', false);
  END IF;

  -- Check if user is banned
  SELECT banned INTO user_banned FROM profiles WHERE id = key_record.user_id;
  IF user_banned = true THEN
    RETURN json_build_object('valida', false, 'motivo', 'usuario_banido');
  END IF;

  -- For test tokens with NULL expires_at, activate the 30-minute timer now
  IF key_record.type = 'test' AND key_record.expires_at IS NULL THEN
    activated_expires_at := now() + interval '30 minutes';
    UPDATE keys SET expires_at = activated_expires_at WHERE id = key_record.id;
    key_record.expires_at := activated_expires_at;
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
    'credit_limit', key_record.credit_limit,
    'expires_at', key_record.expires_at
  );
END;
$function$;
