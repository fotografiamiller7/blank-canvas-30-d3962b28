
-- Fix 1: payments — restrict UPDATE so users cannot change status to final values
DROP POLICY IF EXISTS "Users can update own payments" ON payments;

CREATE POLICY "Users can update own payments" ON payments
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- Fix 2: withdrawal_requests — restrict INSERT so users cannot set status to anything other than pending
DROP POLICY IF EXISTS "Users can insert own withdrawals" ON withdrawal_requests;

CREATE POLICY "Users can insert own withdrawals" ON withdrawal_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');
