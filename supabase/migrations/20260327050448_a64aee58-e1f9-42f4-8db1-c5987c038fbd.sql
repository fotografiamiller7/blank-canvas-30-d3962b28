-- Add receipt_url and processed_by columns to withdrawal_requests
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS receipt_url TEXT,
ADD COLUMN IF NOT EXISTS processed_by UUID REFERENCES auth.users(id);

-- Create a storage bucket for withdrawal receipts
INSERT INTO storage.buckets (id, name, public) 
VALUES ('withdrawal-receipts', 'withdrawal-receipts', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for withdrawal receipts
-- Admins can do everything
CREATE POLICY "Admins have full access to withdrawal receipts"
ON storage.objects FOR ALL
USING (bucket_id = 'withdrawal-receipts' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'withdrawal-receipts' AND public.has_role(auth.uid(), 'admin'));

-- Users can only view their own receipts
CREATE POLICY "Users can view their own withdrawal receipts"
ON storage.objects FOR SELECT
USING (bucket_id = 'withdrawal-receipts' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Add a setting for minimum withdrawal amount if it doesn't exist
INSERT INTO public.app_settings (key, value)
VALUES ('min_withdrawal_amount', '20')
ON CONFLICT (key) DO NOTHING;