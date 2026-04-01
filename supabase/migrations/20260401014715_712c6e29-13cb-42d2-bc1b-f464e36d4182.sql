-- Add new columns to withdrawal_requests for better affiliate tracking
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS purchaser_id UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES public.payments(id),
ADD COLUMN IF NOT EXISTS commission_rate NUMERIC;

-- Add new columns to profiles for aggregated affiliate statistics
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS total_earned_commissions NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_withdrawn_commissions NUMERIC DEFAULT 0;

-- Update the function that calculates commission balances to include totals
CREATE OR REPLACE FUNCTION public.update_profile_commission_balance_by_user(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_balance NUMERIC;
  v_earned NUMERIC;
  v_withdrawn NUMERIC;
BEGIN
  -- Calculate total earned (status='credit')
  SELECT COALESCE(SUM(amount), 0) INTO v_earned
  FROM public.withdrawal_requests
  WHERE user_id = p_user_id AND (status = 'credit' OR type = 'credit');

  -- Calculate total withdrawn (status='paid' or 'completed' and type='withdrawal')
  SELECT COALESCE(SUM(amount), 0) INTO v_withdrawn
  FROM public.withdrawal_requests
  WHERE user_id = p_user_id AND status IN ('paid', 'approved', 'completed') AND type = 'withdrawal';

  -- Calculate current balance
  -- Credits minus all non-rejected withdrawals (pending, paid, etc)
  SELECT 
    v_earned -
    COALESCE(SUM(amount), 0)
  INTO v_balance
  FROM public.withdrawal_requests
  WHERE user_id = p_user_id AND status IN ('pending', 'paid', 'approved', 'completed') AND type = 'withdrawal';

  -- Update profile with all stats
  UPDATE public.profiles
  SET commission_balance = v_balance,
      total_earned_commissions = v_earned,
      total_withdrawn_commissions = v_withdrawn,
      updated_at = now()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Update the process_payment_approval function to populate new columns and send notifications
CREATE OR REPLACE FUNCTION public.process_payment_approval(p_order_id text, p_user_id uuid DEFAULT NULL)
RETURNS jsonb AS $$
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

  -- Determine token type and configuration
  v_token_type := COALESCE(v_payment.token_type, 'pro');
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

  -- Generate the token key using existing public function
  v_key := public.generate_token_string(v_prefix);

  v_buyer_id := COALESCE(p_user_id, v_payment.user_id);

  -- Create the new access key
  INSERT INTO public.keys (user_id, key, type, expires_at, credit_limit)
  VALUES (v_buyer_id, v_key, v_token_type, v_expires_at, v_credit_limit)
  RETURNING id INTO v_key_id;

  -- Mark payment as approved
  UPDATE public.payments SET status = 'approved' WHERE id = v_payment.id;

  -- Affiliate commission logic
  SELECT referred_by, username INTO v_ref_code, v_buyer_username FROM public.profiles WHERE id = v_buyer_id;
  
  IF v_ref_code IS NOT NULL THEN
    SELECT id INTO v_referrer_id FROM public.profiles WHERE affiliate_code = v_ref_code;
    
    IF v_referrer_id IS NOT NULL AND v_referrer_id != v_buyer_id THEN
      -- Fetch commission rate from settings, default to 25%
      SELECT COALESCE(value::numeric, 25) INTO v_commission_rate 
      FROM public.app_settings 
      WHERE key = 'affiliate_commission_percentage';
      
      v_commission := ROUND(v_payment.amount * (v_commission_rate / 100.0), 2);

      IF v_commission > 0 THEN
        -- Insert commission record with new metadata columns
        INSERT INTO public.withdrawal_requests (
          user_id, 
          amount, 
          pix_key, 
          status, 
          type, 
          notes, 
          purchaser_id, 
          payment_id, 
          commission_rate
        )
        VALUES (
          v_referrer_id, 
          v_commission, 
          '', 
          'credit', 
          'credit', 
          'Comissão ' || v_commission_rate || '% - R$' || v_payment.amount::text || ' - compra de ' || COALESCE(v_buyer_username, v_buyer_id::text),
          v_buyer_id,
          v_payment.id,
          v_commission_rate
        );

        -- Send notification to affiliate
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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Sync stats for all users after schema change
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id FROM public.profiles LOOP
    PERFORM public.update_profile_commission_balance_by_user(r.id);
  END LOOP;
END $$;