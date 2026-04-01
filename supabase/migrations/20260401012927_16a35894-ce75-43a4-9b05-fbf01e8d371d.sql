-- Add missing WhatsApp tracking columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS whatsapp_afiliados_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS whatsapp_manutencao_sent_at TIMESTAMP WITH TIME ZONE;

-- Add comments for documentation
COMMENT ON COLUMN public.profiles.whatsapp_afiliados_sent_at IS 'Last time an affiliate-related WhatsApp message was sent';
COMMENT ON COLUMN public.profiles.whatsapp_manutencao_sent_at IS 'Last time a system maintenance WhatsApp message was sent';

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_whatsapp_afiliados_sent_at ON public.profiles (whatsapp_afiliados_sent_at);
CREATE INDEX IF NOT EXISTS idx_profiles_whatsapp_manutencao_sent_at ON public.profiles (whatsapp_manutencao_sent_at);
