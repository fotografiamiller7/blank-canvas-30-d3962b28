DROP POLICY IF EXISTS "Users can update own payments" ON public.payments;

CREATE POLICY "Users can update own payments"
  ON public.payments
  FOR UPDATE
  TO public
  USING ((auth.uid() = user_id) AND (status = 'pending'::text))
  WITH CHECK ((auth.uid() = user_id) AND (status = 'pending'::text));