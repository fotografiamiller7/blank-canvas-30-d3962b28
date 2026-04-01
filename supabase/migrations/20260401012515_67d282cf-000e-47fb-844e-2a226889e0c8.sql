-- Add missing tracking columns to keys table
ALTER TABLE public.keys 
ADD COLUMN IF NOT EXISTS support_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS retest_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS community_sent_at TIMESTAMP WITH TIME ZONE;

-- Add pix_type to withdrawal_requests if missing
ALTER TABLE public.withdrawal_requests
ADD COLUMN IF NOT EXISTS pix_type TEXT;

-- Create a table for WhatsApp marketing logs
CREATE TABLE IF NOT EXISTS public.marketing_whatsapp_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users NOT NULL,
    admin_id UUID REFERENCES auth.users NOT NULL,
    template_name TEXT,
    message_content TEXT,
    status TEXT DEFAULT 'sent',
    error_message TEXT,
    sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on the new table
ALTER TABLE public.marketing_whatsapp_logs ENABLE ROW LEVEL SECURITY;

-- Admins can do everything
CREATE POLICY "Admins can manage WhatsApp logs" 
ON public.marketing_whatsapp_logs 
FOR ALL 
TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = auth.uid() AND role = 'admin'
    )
);

-- Users can view their own logs
CREATE POLICY "Users can view their own WhatsApp logs" 
ON public.marketing_whatsapp_logs 
FOR SELECT 
TO authenticated 
USING (user_id = auth.uid());