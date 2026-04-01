
-- Create device_registrations table
CREATE TABLE public.device_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  device_fingerprint text,
  ip_hash text,
  suspicious boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.device_registrations ENABLE ROW LEVEL SECURITY;

-- Only admins can read
CREATE POLICY "Admins can read device_registrations"
ON public.device_registrations FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- No direct client insert (done via trigger/edge function)
CREATE POLICY "No direct insert device_registrations"
ON public.device_registrations FOR INSERT
WITH CHECK (false);

-- Add device_fingerprint to registration_attempts
ALTER TABLE public.registration_attempts ADD COLUMN IF NOT EXISTS device_fingerprint text;

-- Add reward_blocked column to profiles to track if affiliate reward was blocked
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reward_blocked boolean NOT NULL DEFAULT false;

-- Modify handle_new_user to check fingerprint fraud before granting affiliate reward
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_code text;
  ref_code text;
  test_token text;
  referrer_id uuid;
  reward_token text;
  fp text;
  fp_exists boolean;
  is_suspicious boolean := false;
BEGIN
  -- Generate unique affiliate code
  LOOP
    new_code := generate_affiliate_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = new_code);
  END LOOP;

  ref_code := NEW.raw_user_meta_data->>'referred_by';
  fp := NEW.raw_user_meta_data->>'device_fingerprint';

  IF ref_code IS NOT NULL THEN
    SELECT id INTO referrer_id FROM public.profiles WHERE affiliate_code = ref_code;
    IF referrer_id IS NULL THEN
      ref_code := NULL;
    END IF;
  END IF;

  -- Check if device fingerprint already exists (fraud detection)
  IF fp IS NOT NULL AND fp != '' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.device_registrations WHERE device_fingerprint = fp
    ) INTO fp_exists;
    
    IF fp_exists THEN
      is_suspicious := true;
    END IF;
  END IF;

  -- Register device fingerprint
  INSERT INTO public.device_registrations (user_id, device_fingerprint, suspicious)
  VALUES (NEW.id, fp, is_suspicious);

  -- Create profile
  INSERT INTO public.profiles (id, username, phone, phone_verified, phone_verified_at, affiliate_code, referred_by, reward_blocked)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'username',
    NEW.raw_user_meta_data->>'phone',
    true,
    now(),
    new_code,
    ref_code,
    is_suspicious
  );

  -- Auto-create test token with 30 credits
  test_token := generate_token_string('TESTE');
  INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
  VALUES (NEW.id, test_token, 'test', 30, NULL);

  -- Reward referrer with 50-credit pack ONLY if not suspicious
  IF referrer_id IS NOT NULL AND NOT is_suspicious THEN
    reward_token := generate_token_string('PAKC');
    INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
    VALUES (referrer_id, reward_token, 'pack', 50, NULL);
  END IF;

  RETURN NEW;
END;
$$;
