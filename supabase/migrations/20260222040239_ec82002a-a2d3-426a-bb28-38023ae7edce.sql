ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS payment_gateway text NOT NULL DEFAULT 'mercadopago';

INSERT INTO public.app_settings (key, value) VALUES ('active_payment_gateway', 'mercadopago') ON CONFLICT (key) DO NOTHING;