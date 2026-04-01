
-- Helper function to detect gibberish usernames (low vowel ratio)
CREATE OR REPLACE FUNCTION public.is_gibberish_username(uname text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  clean text;
  vowel_count int;
  ratio numeric;
BEGIN
  IF uname IS NULL OR length(uname) < 3 THEN
    RETURN false;
  END IF;
  clean := regexp_replace(lower(uname), '[^a-z]', '', 'g');
  IF length(clean) < 3 THEN
    RETURN false;
  END IF;
  vowel_count := length(regexp_replace(clean, '[^aeiou]', '', 'g'));
  ratio := vowel_count::numeric / length(clean)::numeric;
  -- Pure consonant strings like "dsfdf", "sfddf"
  IF ratio < 0.15 AND length(clean) >= 4 THEN
    RETURN true;
  END IF;
  -- Very short with almost no vowels
  IF length(clean) <= 6 AND vowel_count <= 1 THEN
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

-- Helper function to detect random alphanumeric usernames like "gyzmx4un327"
CREATE OR REPLACE FUNCTION public.is_random_alphanumeric(uname text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  clean text;
  digit_count int;
  letter_count int;
  vowel_count int;
BEGIN
  IF uname IS NULL OR length(uname) < 6 THEN
    RETURN false;
  END IF;
  clean := lower(trim(uname));
  IF clean !~ '^[a-z0-9]+$' THEN
    RETURN false;
  END IF;
  digit_count := length(regexp_replace(clean, '[^0-9]', '', 'g'));
  letter_count := length(regexp_replace(clean, '[^a-z]', '', 'g'));
  IF digit_count >= 2 AND letter_count >= 2 THEN
    vowel_count := length(regexp_replace(regexp_replace(clean, '[^a-z]', '', 'g'), '[^aeiou]', '', 'g'));
    IF vowel_count::numeric / GREATEST(letter_count, 1)::numeric < 0.25 THEN
      RETURN true;
    END IF;
  END IF;
  RETURN false;
END;
$$;

-- Update the handle_new_user trigger to also detect gibberish and random alphanumeric usernames
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
  v_email text;
  v_phone text;
  v_referred_by text;
  v_fingerprint text;
  v_full_name text;
  v_cpf text;
  v_is_bot boolean := false;
  v_affiliate_code text;
  v_fp_count int;
BEGIN
  v_username := new.raw_user_meta_data ->> 'username';
  v_email := new.email;
  v_phone := new.raw_user_meta_data ->> 'phone';
  v_referred_by := new.raw_user_meta_data ->> 'referred_by';
  v_fingerprint := new.raw_user_meta_data ->> 'device_fingerprint';
  v_full_name := new.raw_user_meta_data ->> 'full_name';
  v_cpf := new.raw_user_meta_data ->> 'cpf';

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

  -- Fingerprint duplicate detection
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

  -- Register device fingerprint
  IF v_fingerprint IS NOT NULL THEN
    INSERT INTO device_registrations (user_id, device_fingerprint, suspicious)
    VALUES (new.id, v_fingerprint, v_is_bot);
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
$$;

-- Retroactive: ban accounts with gibberish or random alphanumeric usernames
UPDATE public.profiles
SET banned = true,
    banned_reason = 'Username fake/gibberish detectado',
    reward_blocked = true
WHERE banned = false
  AND username IS NOT NULL
  AND (
    is_gibberish_username(username)
    OR is_random_alphanumeric(username)
  );

-- Expire keys for those newly banned users
UPDATE public.keys
SET expires_at = now()
WHERE user_id IN (
  SELECT id FROM public.profiles
  WHERE banned = true
    AND banned_reason = 'Username fake/gibberish detectado'
)
AND (expires_at IS NULL OR expires_at > now());
