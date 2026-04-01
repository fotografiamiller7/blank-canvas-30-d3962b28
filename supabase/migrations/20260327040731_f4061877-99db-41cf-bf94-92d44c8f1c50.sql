-- Add tracking for WhatsApp support link sent to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS whatsapp_support_link_sent_at TIMESTAMP WITH TIME ZONE;

-- Add tracking for afiliados_update email template to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS afiliados_update_email_sent_at TIMESTAMP WITH TIME ZONE;

-- Add is_pinned to support_tickets for admin prioritization
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE;

-- Add indexes for better performance on tracking columns
CREATE INDEX IF NOT EXISTS idx_profiles_whatsapp_support_link_sent_at ON public.profiles (whatsapp_support_link_sent_at);
CREATE INDEX IF NOT EXISTS idx_profiles_afiliados_update_email_sent_at ON public.profiles (afiliados_update_email_sent_at);
CREATE INDEX IF NOT EXISTS idx_support_tickets_is_pinned ON public.support_tickets (is_pinned);
