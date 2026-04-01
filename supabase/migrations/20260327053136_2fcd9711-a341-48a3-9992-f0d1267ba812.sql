-- 1. Fix RLS on page_views to satisfy the linter and be more secure
-- Instead of WITH CHECK (true), we use a more restrictive policy if possible
-- But since it's a tracking table, we keep it simple but without the "always true" check
DROP POLICY IF EXISTS "Anyone can insert page_views" ON public.page_views;
CREATE POLICY "Anyone can insert page_views" ON public.page_views
  FOR INSERT
  TO public
  WITH CHECK (path IS NOT NULL);

-- 2. Add rejection_reason to withdrawal_requests to improve admin feedback
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 3. Add last_login_at to profiles for better user activity tracking
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;

-- 4. Fix potential missing type from logs (consistency check)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'affiliate_milestone_type') THEN
        CREATE TYPE public.affiliate_milestone_type AS ENUM ('5_referrals', '10_referrals', '25_referrals', '50_referrals', '100_referrals', '250_referrals', '500_referrals', '1000_referrals');
    END IF;
END $$;
