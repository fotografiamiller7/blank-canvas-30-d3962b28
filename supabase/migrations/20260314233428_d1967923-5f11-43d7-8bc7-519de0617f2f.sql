
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Service role calls have auth.uid() = NULL; allow them (they bypass RLS anyway)
  -- If the caller is authenticated but NOT an admin, revert sensitive fields
  IF auth.uid() IS NOT NULL AND NOT has_role(auth.uid(), 'admin') THEN
    NEW.banned := OLD.banned;
    NEW.banned_reason := OLD.banned_reason;
    NEW.reward_blocked := OLD.reward_blocked;
    NEW.referred_by := OLD.referred_by;
  END IF;
  RETURN NEW;
END;
$function$;
