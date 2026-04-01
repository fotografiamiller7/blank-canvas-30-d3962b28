-- Add affiliate_commission_percentage to app_settings if not exists
INSERT INTO app_settings (key, value)
SELECT 'affiliate_commission_percentage', '25'
WHERE NOT EXISTS (SELECT 1 FROM app_settings WHERE key = 'affiliate_commission_percentage');

-- Update process_payment_approval to use the dynamic commission rate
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
  v_expires_at timestamptz;
  v_key_id uuid;
  v_buyer_id uuid;
  v_ref_code text;
  v_referrer_id uuid;
  v_commission numeric;
  v_commission_rate numeric;
  v_duration_val text;
  v_duration_unit text;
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
  v_expires_at := NULL;

  IF v_token_type LIKE 'pack_%' THEN
    v_credit_limit := COALESCE(NULLIF(split_part(v_token_type, '_', 2), '')::int, 50);
    v_token_type := 'pack';
    v_prefix := 'PAKC';
  ELSIF v_token_type LIKE 'timed_%' THEN
    v_duration_val := split_part(v_token_type, '_', 2); -- e.g. '12h' or '7d'
    v_duration_unit := right(v_duration_val, 1);
    v_duration_val := left(v_duration_val, length(v_duration_val) - 1);
    
    IF v_duration_unit = 'h' THEN
      v_expires_at := now() + (v_duration_val || ' hours')::interval;
    ELSIF v_duration_unit = 'd' THEN
      v_expires_at := now() + (v_duration_val || ' days')::interval;
    END IF;
    
    v_token_type := 'timed';
    v_prefix := 'TIME';
  ELSIF v_token_type = 'basic' THEN
    v_prefix := 'BASIC';
  ELSE
    v_prefix := 'PRO';
  END IF;

  v_key := generate_token_string(v_prefix);

  v_buyer_id := COALESCE(p_user_id, v_payment.user_id);

  INSERT INTO keys (user_id, key, type, expires_at, credit_limit)
  VALUES (v_buyer_id, v_key, v_token_type, v_expires_at, v_credit_limit)
  RETURNING id INTO v_key_id;

  UPDATE payments SET status = 'approved' WHERE order_id = p_order_id;

  -- Affiliate commission logic
  SELECT referred_by INTO v_ref_code FROM profiles WHERE id = v_buyer_id;
  
  IF v_ref_code IS NOT NULL THEN
    SELECT id INTO v_referrer_id FROM profiles WHERE affiliate_code = v_ref_code;
    
    IF v_referrer_id IS NOT NULL THEN
      -- Fetch commission rate from settings, default to 25%
      SELECT COALESCE(value::numeric, 25) INTO v_commission_rate 
      FROM app_settings 
      WHERE key = 'affiliate_commission_percentage';
      
      v_commission := ROUND(v_payment.amount * (v_commission_rate / 100.0), 2);

      IF v_commission > 0 THEN
        INSERT INTO withdrawal_requests (user_id, amount, pix_key, status, notes)
        VALUES (v_referrer_id, v_commission, '', 'credit', 'Comissão ' || v_commission_rate || '% - R$' || v_payment.amount::text || ' - compra de ' || v_buyer_id::text);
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
