-- Seed default price settings
INSERT INTO public.app_settings (key, value)
VALUES 
  ('pro_token_price', '150'),
  ('basic_token_price', '80')
ON CONFLICT (key) DO NOTHING;