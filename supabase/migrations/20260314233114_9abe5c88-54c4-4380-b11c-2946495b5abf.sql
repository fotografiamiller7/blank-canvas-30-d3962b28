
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
    -- Check if fingerprint exists on ANY previous registration
    SELECT EXISTS (
      SELECT 1 FROM public.device_registrations WHERE device_fingerprint = fp
    ) INTO fp_exists;
    
    IF fp_exists THEN
      is_suspicious := true;
    END IF;

    -- Check if fingerprint is linked to ANY banned user → immediate ban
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
    -- Ban immediately if fingerprint linked to banned user OR is suspicious
    CASE WHEN fp_banned THEN true WHEN is_suspicious THEN true ELSE false END,
    CASE WHEN fp_banned THEN 'Dispositivo vinculado a conta banida'
         WHEN is_suspicious THEN 'Cadastro suspeito - atividade bloqueada automaticamente'
         ELSE NULL END
  );

  -- Only create test token if NOT banned
  IF NOT fp_banned AND NOT is_suspicious THEN
    test_token := generate_token_string('TESTE');
    INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
    VALUES (NEW.id, test_token, 'test', 30, NULL);
  END IF;

  -- Log to fraud audit if banned
  IF fp_banned THEN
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
