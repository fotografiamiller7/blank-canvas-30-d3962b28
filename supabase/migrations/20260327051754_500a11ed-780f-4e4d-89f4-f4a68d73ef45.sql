-- Add admin_notes column to withdrawal_requests
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS admin_notes TEXT;

-- Update RLS policies (just in case, though admins usually have full access)
-- The existing policies already allow admins to read/update all withdrawals.
