
-- Update RLS policy to include pack keys and remove pro/basic from whitelist
DROP POLICY IF EXISTS "Anyone can read non-sensitive settings" ON app_settings;

CREATE POLICY "Anyone can read non-sensitive settings"
ON app_settings
FOR SELECT
TO public
USING (
  key = ANY (ARRAY[
    'mercadopago_public_key'::text,
    'affiliate_enabled'::text,
    'maintenance_mode'::text
  ])
  OR key ~~ 'pack_%_price'::text
);
