CREATE TABLE public.reseller_customizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  extension_name text DEFAULT 'Nexxus PRO',
  support_url text,
  support_email text,
  support_whatsapp text,
  custom_logo_url text,
  welcome_message text,
  footer_text text,
  primary_color text DEFAULT '#3B82F6',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.reseller_customizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own customization"
ON public.reseller_customizations FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own customization"
ON public.reseller_customizations FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own customization"
ON public.reseller_customizations FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can read all customizations"
ON public.reseller_customizations FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));