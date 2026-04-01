
-- Table for blocked/disposable email domains
CREATE TABLE public.blocked_email_domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.blocked_email_domains ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read blocked_email_domains" ON public.blocked_email_domains
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert blocked_email_domains" ON public.blocked_email_domains
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete blocked_email_domains" ON public.blocked_email_domains
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'));

-- Seed with known disposable domains from the screenshot
INSERT INTO public.blocked_email_domains (domain) VALUES
  ('sindhier.com'),('binich.com'),('rulersonline.com'),('vfrfrr.com'),
  ('guerrillamail.com'),('guerrillamailblock.com'),('grr.la'),('sharklasers.com'),
  ('tempmail.com'),('temp-mail.org'),('throwaway.email'),('mailinator.com'),
  ('yopmail.com'),('dispostable.com'),('maildrop.cc'),('fakeinbox.com'),
  ('tempail.com'),('10minutemail.com'),('trashmail.com'),('mohmal.com'),
  ('getnada.com'),('emailondeck.com'),('tempr.email'),('discard.email'),
  ('tmpmail.net'),('tmpmail.org'),('bupmail.com'),('mailnesia.com'),
  ('guerrillamail.info'),('guerrillamail.net'),('guerrillamail.de'),
  ('emailfake.com'),('crazymailing.com'),('tempmailo.com'),('burnermail.io');

-- Update handle_new_user to check disposable email domains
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
BEGIN
  LOOP
    new_code := generate_affiliate_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = new_code);
  END LOOP;

  ref_code := NEW.raw_user_meta_data->>'referred_by';
  fp := NEW.raw_user_meta_data->>'device_fingerprint';

  -- Extract email domain and check against blocked list
  email_domain := lower(split_part(NEW.email, '@', 2));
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

  -- Auto-create test token with 20 credits
  test_token := generate_token_string('TESTE');
  INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
  VALUES (NEW.id, test_token, 'test', 20, NULL);

  IF referrer_id IS NOT NULL AND NOT is_suspicious THEN
    reward_token := generate_token_string('PAKC');
    INSERT INTO public.keys (user_id, key, type, credit_limit, expires_at)
    VALUES (referrer_id, reward_token, 'pack', 100, NULL);
  END IF;

  RETURN NEW;
END;
$function$;
