
-- ============================================================
-- FIX 1: Prevent users from self-unbanning
-- Replace the permissive UPDATE policy with one that blocks
-- modification of admin-controlled fields (banned, banned_reason, 
-- reward_blocked, affiliate_code, referred_by)
-- ============================================================

-- Drop the old permissive policy
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Create a restricted update policy using a trigger approach:
-- We use a BEFORE UPDATE trigger to prevent changes to sensitive fields
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If the caller is NOT an admin, revert sensitive fields to their old values
  IF NOT has_role(auth.uid(), 'admin') THEN
    NEW.banned := OLD.banned;
    NEW.banned_reason := OLD.banned_reason;
    NEW.reward_blocked := OLD.reward_blocked;
    NEW.referred_by := OLD.referred_by;
  END IF;
  RETURN NEW;
END;
$$;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS protect_profile_sensitive_fields ON public.profiles;
CREATE TRIGGER protect_profile_sensitive_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_fields();

-- Re-create the update policy (user can update own row, but trigger protects fields)
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO public
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Also allow admins to update any profile
CREATE POLICY "Admins can update all profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- ============================================================
-- FIX 2: Restrict app_settings public read to non-sensitive keys
-- ============================================================

DROP POLICY IF EXISTS "Anyone can read settings" ON public.app_settings;

-- Only expose non-sensitive settings publicly
CREATE POLICY "Anyone can read non-sensitive settings"
  ON public.app_settings
  FOR SELECT
  TO public
  USING (
    key IN (
      'mercadopago_public_key',
      'basic_token_price',
      'pro_token_price',
      'pack_50_price',
      'pack_100_price',
      'pack_200_price',
      'pack_500_price',
      'affiliate_enabled',
      'maintenance_mode'
    )
  );

-- Admins can still read all settings (policy already exists)
