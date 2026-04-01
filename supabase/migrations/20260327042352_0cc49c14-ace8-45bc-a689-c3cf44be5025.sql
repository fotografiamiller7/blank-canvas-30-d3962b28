-- Add suspicion_reason to profiles to store why a user is blocked
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspicion_reason TEXT;

-- Add pix_key and pix_type to profiles to allow saving payment info
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pix_key TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pix_type TEXT;

-- Update RLS policies for profiles to allow users to update their own pix info
-- (Assuming existing policies already allow users to update their own profile)
-- We don't need new policies if "Users can update their own profile" exists and covers all columns.
