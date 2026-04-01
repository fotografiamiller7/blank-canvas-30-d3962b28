
-- Drop the overly permissive UPDATE policy on profiles
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Create a restricted UPDATE policy that only allows updating safe columns
CREATE POLICY "Users can update own profile safe columns"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Create a trigger function to prevent modification of admin-protected columns
CREATE OR REPLACE FUNCTION public.protect_profile_admin_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Prevent users from modifying admin-protected columns
  IF OLD.banned IS DISTINCT FROM NEW.banned THEN
    NEW.banned := OLD.banned;
  END IF;
  IF OLD.banned_reason IS DISTINCT FROM NEW.banned_reason THEN
    NEW.banned_reason := OLD.banned_reason;
  END IF;
  IF OLD.reward_blocked IS DISTINCT FROM NEW.reward_blocked THEN
    NEW.reward_blocked := OLD.reward_blocked;
  END IF;
  IF OLD.phone_verified IS DISTINCT FROM NEW.phone_verified THEN
    NEW.phone_verified := OLD.phone_verified;
  END IF;
  IF OLD.phone_verified_at IS DISTINCT FROM NEW.phone_verified_at THEN
    NEW.phone_verified_at := OLD.phone_verified_at;
  END IF;
  IF OLD.affiliate_code IS DISTINCT FROM NEW.affiliate_code THEN
    NEW.affiliate_code := OLD.affiliate_code;
  END IF;
  IF OLD.referred_by IS DISTINCT FROM NEW.referred_by THEN
    NEW.referred_by := OLD.referred_by;
  END IF;
  IF OLD.recovery_email_sent_at IS DISTINCT FROM NEW.recovery_email_sent_at THEN
    NEW.recovery_email_sent_at := OLD.recovery_email_sent_at;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop old trigger if exists and create new one
DROP TRIGGER IF EXISTS protect_profile_admin_columns_trigger ON public.profiles;
CREATE TRIGGER protect_profile_admin_columns_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_admin_columns();
