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
  v_buyer_username text;
  v_existing_sub RECORD;
  v_sub_expires_at timestamptz;
BEGIN
  -- Select payment with lock to prevent race conditions
  SELECT * INTO v_payment
  FROM public.payments
  WHERE order_id = p_order_id
  FOR UPDATE SKIP LOCKED;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('already_processed', true, 'reason', 'not_found_or_locked');
  END IF;

  IF v_payment.status = 'approved' THEN
    RETURN jsonb_build_object('already_processed', true, 'reason', 'already_approved');
  END IF;

  v_token_type := COALESCE(v_payment.token_type, 'pro');
  v_buyer_id := COALESCE(p_user_id, v_payment.user_id);

  -- Handle reseller_subscription separately
  IF v_token_type = 'reseller_subscription' THEN
    -- Check for existing subscription
    SELECT * INTO v_existing_sub
    FROM public.reseller_subscriptions
    WHERE user_id = v_buyer_id;

    IF v_existing_sub IS NOT NULL AND v_existing_sub.status = 'active' AND v_existing_sub.expires_at > now() THEN
      -- Extend from current expiry
      v_sub_expires_at := v_existing_sub.expires_at + interval '30 days';
      UPDATE public.reseller_subscriptions
      SET expires_at = v_sub_expires_at
      WHERE id = v_existing_sub.id;
    ELSIF v_existing_sub IS NOT NULL THEN
      -- Reactivate
      v_sub_expires_at := now() + interval '30 days';
      UPDATE public.reseller_subscriptions
      SET expires_at = v_sub_expires_at, started_at = now(), status = 'active'
      WHERE id = v_existing_sub.id;
    ELSE
      -- Create new
      v_sub_expires_at := now() + interval '30 days';
      INSERT INTO public.reseller_subscriptions (user_id, status, started_at, expires_at)
      VALUES (v_buyer_id, 'active', now(), v_sub_expires_at);
    END IF;

    -- Mark payment as approved
    UPDATE public.payments SET status = 'approved' WHERE id = v_payment.id;

    RETURN jsonb_build_object(
      'processed', true,
      'token_type', 'reseller_subscription',
      'user_id', v_buyer_id::text,
      'amount', v_payment.amount,
      'reseller_expires_at', v_sub_expires_at
    );
  END IF;

  -- Normal token flow
  v_credit_limit := NULL;
  v_expires_at := NULL;

  IF v_token_type LIKE 'pack_%' THEN
    v_credit_limit := COALESCE(NULLIF(split_part(v_token_type, '_', 2), '')::int, 50);
    v_token_type := 'pack';
    v_prefix := 'PAKC';
  ELSIF v_token_type LIKE 'timed_%' THEN
    v_duration_val := split_part(v_token_type, '_', 2);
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

  v_key := public.generate_token_string(v_prefix);

  INSERT INTO public.keys (user_id, key, type, expires_at, credit_limit)
  VALUES (v_buyer_id, v_key, v_token_type, v_expires_at, v_credit_limit)
  RETURNING id INTO v_key_id;

  UPDATE public.payments SET status = 'approved' WHERE id = v_payment.id;

  -- Affiliate commission logic
  SELECT referred_by, username INTO v_ref_code, v_buyer_username FROM public.profiles WHERE id = v_buyer_id;
  
  IF v_ref_code IS NOT NULL THEN
    SELECT id INTO v_referrer_id FROM public.profiles WHERE affiliate_code = v_ref_code;
    
    IF v_referrer_id IS NOT NULL AND v_referrer_id != v_buyer_id THEN
      SELECT COALESCE(value::numeric, 25) INTO v_commission_rate 
      FROM public.app_settings 
      WHERE key = 'affiliate_commission_percentage';
      
      v_commission := ROUND(v_payment.amount * (v_commission_rate / 100.0), 2);

      IF v_commission > 0 THEN
        INSERT INTO public.withdrawal_requests (
          user_id, amount, pix_key, status, type, notes, purchaser_id, payment_id, commission_rate
        )
        VALUES (
          v_referrer_id, v_commission, '', 'credit', 'credit', 
          'Comissão ' || v_commission_rate || '% - R$' || v_payment.amount::text || ' - compra de ' || COALESCE(v_buyer_username, v_buyer_id::text),
          v_buyer_id, v_payment.id, v_commission_rate
        );

        INSERT INTO public.notifications (user_id, message)
        VALUES (v_referrer_id, 'Você recebeu R$' || v_commission::text || ' em comissão de uma venda!');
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