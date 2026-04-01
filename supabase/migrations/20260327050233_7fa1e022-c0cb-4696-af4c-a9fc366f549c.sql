-- Update and sync prices in app_settings to match the intended pricing strategy
INSERT INTO app_settings (key, value) VALUES
('pack_50_price', '29.90'),
('pack_150_price', '69.90'),
('pack_400_price', '149.90'),
('pack_1000_price', '299.90'),
('pack_5000_price', '999.90'),
('timed_12h_price', '29.90'),
('timed_7d_price', '89.90'),
('timed_14d_price', '149.90'),
('timed_30d_price', '249.90'),
('basic_token_price', '29.90'),
('pro_token_price', '69.90')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Remove legacy pack prices that are no longer used in the current UI
DELETE FROM app_settings 
WHERE key IN ('pack_100_price', 'pack_200_price', 'pack_250_price');