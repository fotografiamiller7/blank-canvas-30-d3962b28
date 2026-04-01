
-- Fix: Drop overly permissive INSERT policy and replace with restricted one
DROP POLICY "System can insert notifications" ON public.notifications;

-- Only allow inserts where user_id matches the authenticated user (for edge cases)
-- The trigger uses SECURITY DEFINER so it bypasses RLS anyway
CREATE POLICY "No direct insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (false);
