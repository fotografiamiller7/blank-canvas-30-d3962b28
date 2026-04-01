-- 1. Add missing indexes for performance on foreign keys and frequently queried columns
CREATE INDEX IF NOT EXISTS idx_profiles_referred_by ON public.profiles(referred_by);
CREATE INDEX IF NOT EXISTS idx_keys_user_id ON public.keys(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user_id ON public.withdrawal_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON public.support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_ticket_id ON public.support_messages(ticket_id);
CREATE INDEX IF NOT EXISTS idx_notifications_ticket_id ON public.notifications(ticket_id);

-- 2. Update purge_fraud_rewards to include the 250 credits pack (milestone reward)
CREATE OR REPLACE FUNCTION public.purge_fraud_rewards()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  purged_count integer := 0;
  affected_affiliates jsonb := '[]'::jsonb;
  rec RECORD;
BEGIN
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
    -- Target packs of 50, 100, and 250 (which are reward tiers)
    -- created around the same time as the fraudulent user registration
    DELETE FROM keys
    WHERE user_id = rec.referrer_id
      AND type = 'pack'
      AND credit_limit IN (50, 100, 250)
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
$function$;

-- 3. Update protect_profile_admin_columns to include newly added admin-only fields
CREATE OR REPLACE FUNCTION public.protect_profile_admin_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  -- Prevent users from modifying admin-protected columns
  IF OLD.banned IS DISTINCT FROM NEW.banned THEN
    NEW.banned := OLD.banned;
  END IF;
  IF OLD.banned_reason IS DISTINCT FROM NEW.banned_reason THEN
    NEW.banned_reason := OLD.banned_reason;
  END IF;
  IF OLD.reward_blocked IS DISTINCT FROM NEW.reward_blocked THEN
    NEW.reward_blocked := OLD.reward_blocked;
  END IF;
  IF OLD.suspicion_reason IS DISTINCT FROM NEW.suspicion_reason THEN
    NEW.suspicion_reason := OLD.suspicion_reason;
  END IF;
  IF OLD.phone_verified IS DISTINCT FROM NEW.phone_verified THEN
    NEW.phone_verified := OLD.phone_verified;
  END IF;
  IF OLD.phone_verified_at IS DISTINCT FROM NEW.phone_verified_at THEN
    NEW.phone_verified_at := OLD.phone_verified_at;
  END IF;
  IF OLD.affiliate_code IS DISTINCT FROM NEW.affiliate_code THEN
    NEW.affiliate_code := OLD.affiliate_code;
  END IF;
  IF OLD.referred_by IS DISTINCT FROM NEW.referred_by THEN
    NEW.referred_by := OLD.referred_by;
  END IF;
  IF OLD.recovery_email_sent_at IS DISTINCT FROM NEW.recovery_email_sent_at THEN
    NEW.recovery_email_sent_at := OLD.recovery_email_sent_at;
  END IF;
  IF OLD.whatsapp_support_link_sent_at IS DISTINCT FROM NEW.whatsapp_support_link_sent_at THEN
    NEW.whatsapp_support_link_sent_at := OLD.whatsapp_support_link_sent_at;
  END IF;
  IF OLD.afiliados_update_email_sent_at IS DISTINCT FROM NEW.afiliados_update_email_sent_at THEN
    NEW.afiliados_update_email_sent_at := OLD.afiliados_update_email_sent_at;
  END IF;
  
  RETURN NEW;
END;
$function$;
