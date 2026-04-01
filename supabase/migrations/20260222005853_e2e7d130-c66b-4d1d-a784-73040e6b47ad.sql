
-- 1. Add affiliate_code column
ALTER TABLE public.profiles ADD COLUMN affiliate_code text UNIQUE;

-- 2. Create function to generate random 8-char code
CREATE OR REPLACE FUNCTION public.generate_affiliate_code()
RETURNS text
LANGUAGE plpgsql
AS $function$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$function$;

-- 3. Update handle_new_user trigger to include affiliate_code
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  new_code text;
BEGIN
  LOOP
    new_code := generate_affiliate_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = new_code);
  END LOOP;

  INSERT INTO public.profiles (id, username, affiliate_code)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'username', new_code);
  RETURN NEW;
END;
$function$;

-- 4. Backfill existing users
UPDATE public.profiles SET affiliate_code = generate_affiliate_code() WHERE affiliate_code IS NULL;
