
-- Tabela phone_verifications
CREATE TABLE public.phone_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  email text NOT NULL,
  otp_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_phone_verifications_phone ON public.phone_verifications(phone);
CREATE INDEX idx_phone_verifications_email ON public.phone_verifications(email);

ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;

-- Colunas phone no profiles
ALTER TABLE public.profiles ADD COLUMN phone text UNIQUE;
ALTER TABLE public.profiles ADD COLUMN phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN phone_verified_at timestamptz;

-- Atualizar trigger handle_new_user
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_code text;
  ref_code text;
BEGIN
  LOOP
    new_code := generate_affiliate_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = new_code);
  END LOOP;

  ref_code := NEW.raw_user_meta_data->>'referred_by';

  IF ref_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = ref_code) THEN
    ref_code := NULL;
  END IF;

  INSERT INTO public.profiles (id, username, phone, phone_verified, phone_verified_at, affiliate_code, referred_by)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'username',
    NEW.raw_user_meta_data->>'phone',
    true,
    now(),
    new_code,
    ref_code
  );
  RETURN NEW;
END;
$function$;
