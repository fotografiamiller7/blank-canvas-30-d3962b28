-- Create admin activity logs table
CREATE TABLE public.admin_activity_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    admin_id UUID REFERENCES auth.users NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- Create policies (only admins can view)
CREATE POLICY "Admins can view activity logs" 
ON public.admin_activity_logs 
FOR SELECT 
USING (
    EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = auth.uid() AND role = 'admin'
    )
);

-- Create marketing email logs table
CREATE TABLE public.marketing_email_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users NOT NULL,
    subject TEXT NOT NULL,
    template_id TEXT,
    sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    status TEXT NOT NULL DEFAULT 'sent',
    error_message TEXT
);

-- Enable RLS
ALTER TABLE public.marketing_email_logs ENABLE ROW LEVEL SECURITY;

-- Create policies (admins can view all, users can view their own)
CREATE POLICY "Users can view their own email logs" 
ON public.marketing_email_logs 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all email logs" 
ON public.marketing_email_logs 
FOR SELECT 
USING (
    EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = auth.uid() AND role = 'admin'
    )
);
