-- Create reseller_subscriptions table
CREATE TABLE public.reseller_subscriptions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

-- Enable RLS
ALTER TABLE public.reseller_subscriptions ENABLE ROW LEVEL SECURITY;

-- Users can read own subscription
CREATE POLICY "Users can read own reseller subscription"
ON public.reseller_subscriptions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can read all
CREATE POLICY "Admins can read all reseller subscriptions"
ON public.reseller_subscriptions
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update all
CREATE POLICY "Admins can update all reseller subscriptions"
ON public.reseller_subscriptions
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- No direct insert/delete from client
CREATE POLICY "No direct insert reseller subscriptions"
ON public.reseller_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (false);

-- Insert default settings
INSERT INTO public.app_settings (key, value) VALUES
  ('reseller_discount_percentage', '30'),
  ('reseller_monthly_price', '50')
ON CONFLICT DO NOTHING;

-- Make reseller settings publicly readable
DROP POLICY IF EXISTS "Anyone can read non-sensitive settings" ON public.app_settings;
CREATE POLICY "Anyone can read non-sensitive settings"
ON public.app_settings
FOR SELECT
TO public
USING (
  key = ANY (ARRAY[
    'mercadopago_public_key', 'affiliate_enabled', 'maintenance_mode',
    'pix_payment_gateway', 'card_payment_gateway', 'trial_duration_minutes',
    'basic_token_price', 'pro_token_price', 'affiliate_commission_percentage',
    'reseller_discount_percentage', 'reseller_monthly_price'
  ])
  OR key ~~ 'pack_%_price'
  OR key ~~ 'timed_%_price'
);