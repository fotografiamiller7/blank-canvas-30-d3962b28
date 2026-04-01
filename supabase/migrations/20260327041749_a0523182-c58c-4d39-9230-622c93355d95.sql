-- Update keys_type_check constraint to include 'timed'
ALTER TABLE public.keys DROP CONSTRAINT IF EXISTS keys_type_check;
ALTER TABLE public.keys ADD CONSTRAINT keys_type_check CHECK (type = ANY (ARRAY['test'::text, 'basic'::text, 'pro'::text, 'pack'::text, 'timed'::text]));

-- Ensure the app_settings policy is updated (already done but good for consistency)
DROP POLICY IF EXISTS "Anyone can read non-sensitive settings" ON public.app_settings;
CREATE POLICY "Anyone can read non-sensitive settings" ON public.app_settings
  FOR SELECT TO public
  USING (
    key = ANY(ARRAY[
      'mercadopago_public_key',
      'affiliate_enabled',
      'maintenance_mode',
      'pix_payment_gateway',
      'card_payment_gateway',
      'trial_duration_minutes'
    ])
    OR key ~~ 'pack_%_price'
    OR key ~~ 'timed_%_price'
  );
