-- Add full_name, cpf and pix_type columns to withdrawal_requests
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS cpf TEXT,
ADD COLUMN IF NOT EXISTS pix_type TEXT;

-- Update RLS policies to ensure these columns are handled correctly
-- (Assuming existing policies allow INSERT for authenticated users)
