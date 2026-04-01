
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
    VALUES (referrer_id, reward_token, 'pack', 50, NULL);
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.purge_fraud_rewards()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  purged_count integer := 0;
  affected_affiliates jsonb := '[]'::jsonb;
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT 
      banned_p.id as banned_user_id,
      banned_p.username as banned_username,
      banned_p.referred_by as ref_code,
      banned_p.created_at as banned_created_at,
      referrer_p.id as referrer_id,
      referrer_p.username as referrer_username
    FROM profiles banned_p
    JOIN profiles referrer_p ON referrer_p.affiliate_code = banned_p.referred_by
    WHERE banned_p.banned = true
      AND banned_p.referred_by IS NOT NULL
  LOOP
    DELETE FROM keys
    WHERE user_id = rec.referrer_id
      AND type = 'pack'
      AND credit_limit IN (50, 100)
      AND created_at BETWEEN rec.banned_created_at - interval '5 minutes' 
                        AND rec.banned_created_at + interval '5 minutes';
    
    IF FOUND THEN
      purged_count := purged_count + 1;
      affected_affiliates := affected_affiliates || jsonb_build_object(
        'referrer_id', rec.referrer_id,
        'referrer_username', rec.referrer_username,
        'banned_user', rec.banned_username
      );
    END IF;
  END LOOP;
  
  RETURN jsonb_build_object(
    'purged_count', purged_count,
    'affected_affiliates', affected_affiliates
  );
END;
$function$;
