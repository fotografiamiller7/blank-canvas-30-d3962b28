
-- =============================================
-- PRIORIDADE 1: Atomic payment processing function
-- =============================================

-- Helper to generate token strings in SQL
CREATE OR REPLACE FUNCTION generate_token_string(prefix text)
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := prefix || '-';
  i int;
  seg int;
BEGIN
  FOR seg IN 1..3 LOOP
    FOR i IN 1..4 LOOP
      result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    IF seg < 3 THEN
      result := result || '-';
    END IF;
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Atomic payment approval function using SELECT ... FOR UPDATE
CREATE OR REPLACE FUNCTION process_payment_approval(
  p_order_id text,
  p_user_id uuid DEFAULT NULL
)
RETURNS jsonb AS $$
DECLARE
  v_payment RECORD;
  v_key text;
  v_prefix text;
  v_token_type text;
  v_credit_limit int;
  v_key_id uuid;
BEGIN
  -- Lock the payment row atomically to prevent race conditions
  SELECT * INTO v_payment
  FROM payments
  WHERE order_id = p_order_id
  FOR UPDATE SKIP LOCKED;

  -- If not found or already locked by another process, return early
  IF NOT FOUND THEN
    RETURN jsonb_build_object('already_processed', true, 'reason', 'not_found_or_locked');
  END IF;

  -- If already approved, skip
  IF v_payment.status = 'approved' THEN
    RETURN jsonb_build_object('already_processed', true, 'reason', 'already_approved');
  END IF;

  -- Parse token type
  v_token_type := COALESCE(v_payment.token_type, 'pro');
  v_credit_limit := NULL;

  IF v_token_type LIKE 'pack_%' THEN
    v_credit_limit := COALESCE(NULLIF(split_part(v_token_type, '_', 2), '')::int, 50);
    v_token_type := 'pack';
  END IF;

  -- Determine prefix
  IF v_token_type = 'basic' THEN
    v_prefix := 'BASIC';
  ELSIF v_token_type = 'pack' THEN
    v_prefix := 'PAKC';
  ELSE
    v_prefix := 'PRO';
  END IF;

  -- Generate key
  v_key := generate_token_string(v_prefix);

  -- Insert the key
  INSERT INTO keys (user_id, key, type, expires_at, credit_limit)
  VALUES (
    COALESCE(p_user_id, v_payment.user_id),
    v_key,
    v_token_type,
    NULL,
    v_credit_limit
  )
  RETURNING id INTO v_key_id;

  -- Update payment status to approved
  UPDATE payments SET status = 'approved' WHERE order_id = p_order_id;

  RETURN jsonb_build_object(
    'processed', true,
    'key_id', v_key_id,
    'key', v_key,
    'token_type', v_token_type,
    'user_id', COALESCE(p_user_id, v_payment.user_id)::text,
    'amount', v_payment.amount
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- =============================================
-- PRIORIDADE 3: Restrict INSERT on payments to enforce status = 'pending'
-- =============================================
DROP POLICY IF EXISTS "Users can insert own payments" ON payments;
CREATE POLICY "Users can insert own payments" ON payments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');
