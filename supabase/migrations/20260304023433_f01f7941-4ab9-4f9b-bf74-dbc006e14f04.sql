
-- Add banned columns to profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS banned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS banned_reason text;

-- Function to ban all suspicious users
CREATE OR REPLACE FUNCTION public.ban_suspicious_users()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  banned_count integer;
BEGIN
  UPDATE profiles
  SET banned = true,
      banned_reason = 'Atividade fraudulenta detectada'
  WHERE reward_blocked = true
    AND banned = false;
  
  GET DIAGNOSTICS banned_count = ROW_COUNT;
  
  RETURN jsonb_build_object('banned_count', banned_count);
END;
$$;

-- Function to purge fraudulent affiliate rewards
CREATE OR REPLACE FUNCTION public.purge_fraud_rewards()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  purged_count integer := 0;
  affected_affiliates jsonb := '[]'::jsonb;
  rec RECORD;
BEGIN
  -- For each banned user who was referred by someone
  FOR rec IN
    SELECT 
      banned_p.id as banned_user_id,
      banned_p.username as banned_username,
      banned_p.referred_by as ref_code,
      banned_p.created_at as banned_created_at,
      referrer_p.id as referrer_id,
      referrer_p.username as referrer_username
    FROM profiles banned_p
    JOIN profiles referrer_p ON referrer_p.affiliate_code = banned_p.referred_by
    WHERE banned_p.banned = true
      AND banned_p.referred_by IS NOT NULL
  LOOP
    -- Delete pack keys (100 credit rewards) given to the referrer 
    -- that were created around the same time as the banned user's registration (within 5 minutes)
    DELETE FROM keys
    WHERE user_id = rec.referrer_id
      AND type = 'pack'
      AND credit_limit = 100
      AND created_at BETWEEN rec.banned_created_at - interval '5 minutes' 
                        AND rec.banned_created_at + interval '5 minutes';
    
    IF FOUND THEN
      purged_count := purged_count + 1;
      affected_affiliates := affected_affiliates || jsonb_build_object(
        'referrer_id', rec.referrer_id,
        'referrer_username', rec.referrer_username,
        'banned_user', rec.banned_username
      );
    END IF;
  END LOOP;
  
  RETURN jsonb_build_object(
    'purged_count', purged_count,
    'affected_affiliates', affected_affiliates
  );
END;
$$;
