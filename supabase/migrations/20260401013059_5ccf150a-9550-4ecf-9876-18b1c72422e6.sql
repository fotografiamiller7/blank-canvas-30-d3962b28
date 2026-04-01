-- Drop the existing policy to ensure we have a clean state
DROP POLICY IF EXISTS "Anyone can read non-sensitive settings" ON public.app_settings;

-- Create the updated policy with the necessary keys
CREATE POLICY "Anyone can read non-sensitive settings"
ON public.app_settings
FOR SELECT
TO public
USING (
  (key = ANY (ARRAY[
    'mercadopago_public_key'::text, 
    'affiliate_enabled'::text, 
    'maintenance_mode'::text, 
    'pix_payment_gateway'::text, 
    'card_payment_gateway'::text, 
    'trial_duration_minutes'::text, 
    'basic_token_price'::text, 
    'pro_token_price'::text, 
    'affiliate_commission_percentage'::text
  ])) 
  OR (key ~~ 'pack_%_price'::text) 
  OR (key ~~ 'timed_%_price'::text)
);