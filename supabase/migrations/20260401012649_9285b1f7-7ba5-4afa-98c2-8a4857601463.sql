-- Add WhatsApp marketing tracking columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS whatsapp_marketing_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS whatsapp_promo_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS whatsapp_news_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS whatsapp_recovery_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS whatsapp_youtube_sent_at TIMESTAMP WITH TIME ZONE;

-- Add admin_id to marketing_email_logs to match marketing_whatsapp_logs
ALTER TABLE public.marketing_email_logs
ADD COLUMN IF NOT EXISTS admin_id UUID REFERENCES auth.users;

-- Update existing logs if possible (optional, but good for data integrity if we can infer it)
-- Since we don't know who sent existing ones, we leave them as NULL

-- Add comments for documentation
COMMENT ON COLUMN public.profiles.whatsapp_marketing_sent_at IS 'Last time a general WhatsApp marketing message was sent';
COMMENT ON COLUMN public.profiles.whatsapp_promo_sent_at IS 'Last time a promotional WhatsApp message was sent';
COMMENT ON COLUMN public.profiles.whatsapp_news_sent_at IS 'Last time a news/features WhatsApp message was sent';
COMMENT ON COLUMN public.profiles.whatsapp_recovery_sent_at IS 'Last time a recovery WhatsApp message was sent';
COMMENT ON COLUMN public.profiles.whatsapp_youtube_sent_at IS 'Last time a YouTube update WhatsApp message was sent';
COMMENT ON COLUMN public.marketing_email_logs.admin_id IS 'Reference to the admin who sent the email campaign';