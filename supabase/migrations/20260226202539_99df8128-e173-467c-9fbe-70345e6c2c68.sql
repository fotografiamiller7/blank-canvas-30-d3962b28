
-- Update process_payment_approval to credit affiliate commissions
CREATE OR REPLACE FUNCTION public.process_payment_approval(p_order_id text, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_payment RECORD;
  v_key text;
  v_prefix text;
  v_token_type text;
  v_credit_limit int;
  v_key_id uuid;
  v_buyer_id uuid;
  v_ref_code text;
  v_referrer_id uuid;
  v_commission numeric;
BEGIN
  SELECT * INTO v_payment
  FROM payments
  WHERE order_id = p_order_id
  FOR UPDATE SKIP LOCKED;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('already_processed', true, 'reason', 'not_found_or_locked');
  END IF;

  IF v_payment.status = 'approved' THEN
    RETURN jsonb_build_object('already_processed', true, 'reason', 'already_approved');
  END IF;

  v_token_type := COALESCE(v_payment.token_type, 'pro');
  v_credit_limit := NULL;

  IF v_token_type LIKE 'pack_%' THEN
    v_credit_limit := COALESCE(NULLIF(split_part(v_token_type, '_', 2), '')::int, 50);
    v_token_type := 'pack';
  END IF;

  IF v_token_type = 'basic' THEN
    v_prefix := 'BASIC';
  ELSIF v_token_type = 'pack' THEN
    v_prefix := 'PAKC';
  ELSE
    v_prefix := 'PRO';
  END IF;

  v_key := generate_token_string(v_prefix);

  v_buyer_id := COALESCE(p_user_id, v_payment.user_id);

  INSERT INTO keys (user_id, key, type, expires_at, credit_limit)
  VALUES (v_buyer_id, v_key, v_token_type, NULL, v_credit_limit)
  RETURNING id INTO v_key_id;

  UPDATE payments SET status = 'approved' WHERE order_id = p_order_id;

  -- Affiliate commission logic
  IF v_token_type IN ('basic', 'pro') THEN
    SELECT referred_by INTO v_ref_code FROM profiles WHERE id = v_buyer_id;
    
    IF v_ref_code IS NOT NULL THEN
      SELECT id INTO v_referrer_id FROM profiles WHERE affiliate_code = v_ref_code;
      
      IF v_referrer_id IS NOT NULL THEN
        IF v_token_type = 'basic' THEN
          v_commission := 20;
        ELSE
          v_commission := 50;
        END IF;

        INSERT INTO withdrawal_requests (user_id, amount, pix_key, status, notes)
        VALUES (v_referrer_id, v_commission, '', 'credit', 'Comissão ' || upper(v_token_type) || ' - compra de ' || v_buyer_id::text);
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'processed', true,
    'key_id', v_key_id,
    'key', v_key,
    'token_type', v_token_type,
    'user_id', v_buyer_id::text,
    'amount', v_payment.amount
  );
END;
$function$;
