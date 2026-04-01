
-- Create milestone type enum
CREATE TYPE public.affiliate_milestone AS ENUM ('5_referrals', '10_referrals');

-- Create milestones tracking table
CREATE TABLE public.affiliate_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone affiliate_milestone NOT NULL,
  key_id uuid REFERENCES public.keys(id) ON DELETE SET NULL,
  rewarded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, milestone)
);

-- RLS: users read own, no direct insert
ALTER TABLE public.affiliate_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own milestones"
  ON public.affiliate_milestones FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "No direct insert milestones"
  ON public.affiliate_milestones FOR INSERT
  TO public
  WITH CHECK (false);
