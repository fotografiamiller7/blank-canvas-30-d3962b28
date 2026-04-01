
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_username text;
  v_email text;
  v_phone text;
  v_referred_by text;
  v_fingerprint text;
  v_full_name text;
  v_cpf text;
  v_ip_hash text;
  v_is_bot boolean := false;
  v_affiliate_code text;
  v_fp_count int;
  v_banned_fp_count int;
BEGIN
  v_username := new.raw_user_meta_data ->> 'username';
  v_email := new.email;
  v_phone := new.raw_user_meta_data ->> 'phone';
  v_referred_by := new.raw_user_meta_data ->> 'referred_by';
  v_fingerprint := new.raw_user_meta_data ->> 'device_fingerprint';
  v_full_name := new.raw_user_meta_data ->> 'full_name';
  v_cpf := new.raw_user_meta_data ->> 'cpf';
  v_ip_hash := new.raw_user_meta_data ->> 'ip_hash';

  -- Bot pattern detection: prefixes
  IF v_username IS NOT NULL AND (
    lower(v_username) LIKE 'ql\_%' OR
    lower(v_username) LIKE 'bot\_%' OR
    lower(v_username) LIKE 'test\_%' OR
    lower(v_username) LIKE 'tmp\_%' OR
    lower(v_username) LIKE 'auto\_%' OR
    lower(v_username) LIKE 'fake\_%' OR
    lower(v_username) ~ '^[a-z]{1,4}_[a-z0-9]{6,}$'
  ) THEN
    v_is_bot := true;
  END IF;

  -- Bot pattern detection: gibberish usernames
  IF NOT v_is_bot AND is_gibberish_username(v_username) THEN
    v_is_bot := true;
  END IF;

  -- Bot pattern detection: random alphanumeric usernames
  IF NOT v_is_bot AND is_random_alphanumeric(v_username) THEN
    v_is_bot := true;
  END IF;

  -- Bot pattern detection: email with 10+ consecutive digits
  IF NOT v_is_bot AND v_email IS NOT NULL AND
    split_part(v_email, '@', 1) ~ '\d{10,}' THEN
    v_is_bot := true;
  END IF;

  -- Fingerprint linked to banned user detection
  IF NOT v_is_bot AND v_fingerprint IS NOT NULL THEN
    SELECT count(*) INTO v_banned_fp_count
    FROM device_registrations dr
    JOIN profiles p ON p.id = dr.user_id
    WHERE dr.device_fingerprint = v_fingerprint
      AND p.banned = true;
    
    IF v_banned_fp_count > 0 THEN
      v_is_bot := true;
    END IF;
  END IF;

  -- Fingerprint duplicate detection (3+ registrations)
  IF NOT v_is_bot AND v_fingerprint IS NOT NULL THEN
    SELECT count(*) INTO v_fp_count
    FROM device_registrations
    WHERE device_fingerprint = v_fingerprint;
    IF v_fp_count >= 3 THEN
      v_is_bot := true;
    END IF;
  END IF;

  -- Generate affiliate code
  v_affiliate_code := generate_affiliate_code();

  INSERT INTO public.profiles (id, username, phone, referred_by, full_name, cpf, banned, banned_reason, reward_blocked, affiliate_code)
  VALUES (
    new.id,
    v_username,
    v_phone,
    v_referred_by,
    v_full_name,
    v_cpf,
    v_is_bot,
    CASE WHEN v_is_bot THEN 'Cadastro automatizado detectado' ELSE NULL END,
    v_is_bot,
    v_affiliate_code
  );

  -- Register device fingerprint with ip_hash
  IF v_fingerprint IS NOT NULL THEN
    INSERT INTO device_registrations (user_id, device_fingerprint, ip_hash, suspicious)
    VALUES (new.id, v_fingerprint, v_ip_hash, v_is_bot);
  END IF;

  -- Generate test token only for non-bot users
  IF NOT v_is_bot THEN
    INSERT INTO keys (user_id, key, type, expires_at)
    VALUES (
      new.id,
      generate_token_string('TEST'),
      'test',
      now() + interval '24 hours'
    );
  END IF;

  RETURN new;
END;
$function$;
