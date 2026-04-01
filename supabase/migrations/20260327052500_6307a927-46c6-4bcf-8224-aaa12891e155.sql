-- Update app_settings with the new suggested prices
-- Pack prices
INSERT INTO app_settings (key, value) VALUES
('pack_50_price', '29.90'),
('pack_150_price', '69.90'),
('pack_400_price', '149.90'),
('pack_1000_price', '299.90'),
('pack_5000_price', '899.90')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Timed prices (Temporary tokens)
INSERT INTO app_settings (key, value) VALUES
('timed_12h_price', '29.90'),
('timed_24h_price', '39.90'),
('timed_48h_price', '59.90'),
('timed_7d_price', '89.90'),
('timed_14d_price', '149.90'),
('timed_30d_price', '249.90'),
('timed_60d_price', '449.90'),
('timed_90d_price', '599.90')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Fixed token prices
INSERT INTO app_settings (key, value) VALUES
('basic_token_price', '29.90'),
('pro_token_price', '69.90')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;