
-- Remove old pack prices and update to new pricing model
DELETE FROM app_settings WHERE key IN ('pack_100_price', 'pack_150_price', 'basic_token_price', 'pro_token_price');

-- Update pack_50 price to new value
UPDATE app_settings SET value = '39.90', updated_at = now() WHERE key = 'pack_50_price';

-- Insert new pack tiers
INSERT INTO app_settings (key, value) VALUES
  ('pack_150_price', '89.90'),
  ('pack_400_price', '149.90'),
  ('pack_1000_price', '249.90');
