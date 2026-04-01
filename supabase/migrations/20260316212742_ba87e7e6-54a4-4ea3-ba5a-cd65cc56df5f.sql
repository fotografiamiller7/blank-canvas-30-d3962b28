
-- 1) Update handle_new_user to detect bot patterns in username/email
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
  fp text;
  fp_exists boolean;
  is_suspicious boolean := false;
  email_domain text;
  domain_blocked boolean := false;
  allowed_domains text[] := ARRAY['gmail.com', 'hotmail.com', 'icloud.com'];
  fp_banned boolean := false;
  v_username text;
  v_email_local text;
  is_bot_pattern boolean := false;
BEGIN
  LOOP
    new_code := generate_affiliate_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = new_code);
  END LOOP;

  ref_code := NEW.raw_user_meta_data->>'referred_by';
  fp := NEW.raw_user_meta_data->>'device_fingerprint';
  v_username := lower(COALESCE(NEW.raw_user_meta_data->>'username', ''));
  v_email_local := lower(split_part(NEW.email, '@', 1));

  -- Bot pattern detection: suspicious username prefixes
  IF v_username ~ '^(ql_|bot_|test_|tmp_|auto_|fake_)' THEN
    is_bot_pattern := true;
  END IF;
  -- Bot pattern: short prefix + underscore + random alphanumeric (6+)
  IF NOT is_bot_pattern AND v_username ~ '^[a-z]{1,4}_[a-z0-9]{6,}$' THEN
    is_bot_pattern := true;
  END IF;
  -- Bot pattern: email local part with 10+ consecutive digits (timestamp)
  IF NOT is_bot_pattern AND v_email_local ~ '[0-9]{10,}' THEN
    is_bot_pattern := true;
  END IF;

  IF is_bot_pattern THEN
    is_suspicious := true;
  END IF;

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

    SELECT EXISTS (
      SELECT 1 FROM public.device_registrations dr
      JOIN public.profiles p ON p.id = dr.user_id
      WHERE dr.device_fingerprint = fp AND p.banned = true
    ) INTO fp_banned;
  END IF;

  INSERT INTO public.device_registrations (user_id, device_fingerprint, suspicious)
  VALUES (NEW.id, fp, is_suspicious);

  INSERT INTO public.profiles (id, username, phone, phone_verified, phone_verified_at, affiliate_code, referred_by, reward_blocked, full_name, cpf, banned, banned_reason)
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
    NEW.raw_user_meta_data->>'cpf',
    CASE WHEN fp_banned THEN true WHEN is_bot_pattern THEN true WHEN is_suspicious THEN true ELSE false END,
    CASE WHEN fp_banned THEN 'Dispositivo vinculado a conta banida'
         WHEN is_bot_pattern THEN 'Cadastro automatizado detectado'
         WHEN is_suspicious THEN 'Cadastro suspeito - atividade bloqueada automaticamente'
         ELSE NULL END
  );

  -- Only create test token if NOT banned
  IF NOT fp_banned AND NOT is_bot_pattern AND NOT is_suspicious THEN
    test_token := generate_token_string('TESTE');
    INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
    VALUES (NEW.id, test_token, 'test', 30, NULL);
  END IF;

  -- Log to fraud audit if bot pattern detected
  IF is_bot_pattern THEN
    INSERT INTO public.fraud_audit_log (trigger_source, trigger_user_id, banned_user_ids, banned_count, details)
    VALUES (
      'handle_new_user_bot_pattern',
      NEW.id,
      ARRAY[NEW.id],
      1,
      jsonb_build_object('reason', 'bot_pattern_detected', 'username', v_username, 'email', NEW.email)
    );
  ELSIF fp_banned THEN
    INSERT INTO public.fraud_audit_log (trigger_source, trigger_user_id, banned_user_ids, banned_count, details)
    VALUES (
      'handle_new_user_fp_ban',
      NEW.id,
      ARRAY[NEW.id],
      1,
      jsonb_build_object('reason', 'fingerprint_linked_to_banned_user', 'fingerprint', fp, 'email', NEW.email)
    );
  END IF;

  RETURN NEW;
END;
$function$;

-- 2) Retroactive ban: ban all users with ql_ prefix usernames
UPDATE public.profiles 
SET banned = true, 
    banned_reason = 'Cadastro automatizado detectado (ql_ pattern)', 
    reward_blocked = true
WHERE lower(username) LIKE 'ql\_%' 
  AND banned = false;

-- 3) Expire all keys for ql_ users
UPDATE public.keys 
SET expires_at = now()
WHERE user_id IN (
  SELECT id FROM public.profiles WHERE lower(username) LIKE 'ql\_%'
)
AND (expires_at IS NULL OR expires_at > now());
