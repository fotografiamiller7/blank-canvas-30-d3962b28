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

  -- Only set referred_by if the code actually exists
  IF ref_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE affiliate_code = ref_code) THEN
    ref_code := NULL;
  END IF;

  INSERT INTO public.profiles (id, username, affiliate_code, referred_by)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'username', new_code, ref_code);
  RETURN NEW;
END;
$function$;