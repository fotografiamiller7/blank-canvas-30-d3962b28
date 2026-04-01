-- Update app_settings policy to include basic and pro token prices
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
      'trial_duration_minutes',
      'basic_token_price',
      'pro_token_price',
      'affiliate_commission_percentage'
    ])
    OR key ~~ 'pack_%_price'
    OR key ~~ 'timed_%_price'
  );