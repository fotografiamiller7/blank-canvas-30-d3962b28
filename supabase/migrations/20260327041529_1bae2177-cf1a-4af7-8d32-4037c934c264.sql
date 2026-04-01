-- Update RLS policy to include trial duration and timed prices
DROP POLICY IF EXISTS "Anyone can read non-sensitive settings" ON app_settings;

CREATE POLICY "Anyone can read non-sensitive settings" ON app_settings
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