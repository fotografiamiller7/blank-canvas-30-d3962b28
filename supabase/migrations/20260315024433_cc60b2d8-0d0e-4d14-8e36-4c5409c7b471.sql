
DROP POLICY "Anyone can read non-sensitive settings" ON public.app_settings;

CREATE POLICY "Anyone can read non-sensitive settings"
ON public.app_settings
FOR SELECT
TO public
USING (
  key = ANY (ARRAY[
    'mercadopago_public_key',
    'basic_token_price',
    'pro_token_price',
    'affiliate_enabled',
    'maintenance_mode'
  ])
  OR key LIKE 'pack_%_price'
);
