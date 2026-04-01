-- Drop the restrictive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can read settings" ON public.app_settings;

-- Create a permissive SELECT policy that allows everyone (including anonymous) to read settings
CREATE POLICY "Anyone can read settings"
ON public.app_settings
FOR SELECT
USING (true);
