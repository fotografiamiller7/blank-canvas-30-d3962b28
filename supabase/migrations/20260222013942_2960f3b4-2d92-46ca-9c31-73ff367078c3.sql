
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS token_type text NOT NULL DEFAULT 'pro';

INSERT INTO public.app_settings (key, value) VALUES ('basic_token_price', '80') ON CONFLICT DO NOTHING;
