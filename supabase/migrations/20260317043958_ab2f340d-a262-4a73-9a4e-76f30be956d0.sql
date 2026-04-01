
-- Simplify handle_new_user: remove all bot detection logic
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_username text;
  v_phone text;
  v_referred_by text;
  v_full_name text;
  v_cpf text;
  v_affiliate_code text;
BEGIN
  v_username := new.raw_user_meta_data ->> 'username';
  v_phone := new.raw_user_meta_data ->> 'phone';
  v_referred_by := new.raw_user_meta_data ->> 'referred_by';
  v_full_name := new.raw_user_meta_data ->> 'full_name';
  v_cpf := new.raw_user_meta_data ->> 'cpf';

  v_affiliate_code := generate_affiliate_code();

  INSERT INTO public.profiles (id, username, phone, referred_by, full_name, cpf, banned, banned_reason, reward_blocked, affiliate_code)
  VALUES (
    new.id,
    v_username,
    v_phone,
    v_referred_by,
    v_full_name,
    v_cpf,
    false,
    NULL,
    false,
    v_affiliate_code
  );

  RETURN new;
END;
$function$;
