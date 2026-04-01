
-- Create registration_attempts table
CREATE TABLE public.registration_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text,
  phone text,
  username text,
  step text NOT NULL DEFAULT 'form',
  failure_reason text,
  ip_hash text,
  user_agent text,
  device_type text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.registration_attempts ENABLE ROW LEVEL SECURITY;

-- Public insert (no auth needed)
CREATE POLICY "Anyone can insert registration_attempts"
ON public.registration_attempts FOR INSERT
WITH CHECK (true);

-- Only admins can read
CREATE POLICY "Admins can read registration_attempts"
ON public.registration_attempts FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Indexes
CREATE INDEX idx_registration_attempts_created_at ON public.registration_attempts(created_at DESC);
CREATE INDEX idx_registration_attempts_step ON public.registration_attempts(step);
CREATE INDEX idx_registration_attempts_email ON public.registration_attempts(email);
