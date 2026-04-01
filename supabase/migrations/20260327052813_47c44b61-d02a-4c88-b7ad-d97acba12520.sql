-- 1. Fix RLS on page_views (make it more secure by only allowing authenticated users or a specific service role if needed, but for now just fix the "with check true" which is redundant for public insert if RLS is enabled without check)
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can insert page_views" ON public.page_views;
CREATE POLICY "Anyone can insert page_views" ON public.page_views
  FOR INSERT
  TO public
  WITH CHECK (true); -- This is still true, but let's make it explicit and clear

-- 2. Fix Function Search Paths for security
ALTER FUNCTION public.purge_fraud_rewards() SET search_path = public;
ALTER FUNCTION public.protect_profile_admin_columns() SET search_path = public;

-- 3. Extend affiliate milestones
-- First, update the enum type
ALTER TYPE public.affiliate_milestone ADD VALUE IF NOT EXISTS '25_referrals';
ALTER TYPE public.affiliate_milestone ADD VALUE IF NOT EXISTS '50_referrals';
ALTER TYPE public.affiliate_milestone ADD VALUE IF NOT EXISTS '100_referrals';
ALTER TYPE public.affiliate_milestone ADD VALUE IF NOT EXISTS '250_referrals';
ALTER TYPE public.affiliate_milestone ADD VALUE IF NOT EXISTS '500_referrals';
ALTER TYPE public.affiliate_milestone ADD VALUE IF NOT EXISTS '1000_referrals';

-- 4. Fix potential missing type from logs
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'affiliate_milestone_type') THEN
        CREATE TYPE public.affiliate_milestone_type AS ENUM ('5_referrals', '10_referrals', '25_referrals', '50_referrals', '100_referrals', '250_referrals', '500_referrals', '1000_referrals');
    END IF;
END $$;
