-- Add withdrawal fee settings
INSERT INTO public.app_settings (key, value)
VALUES 
  ('withdrawal_fee_percentage', '0'),
  ('withdrawal_fee_fixed', '0')
ON CONFLICT (key) DO NOTHING;

-- Add fee_amount column to withdrawal_requests to store the fee taken at the time of request
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS fee_amount NUMERIC DEFAULT 0;