-- Add media columns to marketing_whatsapp_logs
ALTER TABLE public.marketing_whatsapp_logs 
ADD COLUMN IF NOT EXISTS media_url TEXT,
ADD COLUMN IF NOT EXISTS media_type TEXT;

-- Fix security search path for get_analytics_data
ALTER FUNCTION public.get_analytics_data(TEXT, BOOLEAN) 
SET search_path = public;
