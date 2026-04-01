-- Update the protect_profile_admin_columns function to include all tracking columns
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
  
  -- Tracking columns
  IF OLD.recovery_email_sent_at IS DISTINCT FROM NEW.recovery_email_sent_at THEN
    NEW.recovery_email_sent_at := OLD.recovery_email_sent_at;
  END IF;
  IF OLD.whatsapp_support_link_sent_at IS DISTINCT FROM NEW.whatsapp_support_link_sent_at THEN
    NEW.whatsapp_support_link_sent_at := OLD.whatsapp_support_link_sent_at;
  END IF;
  IF OLD.afiliados_update_email_sent_at IS DISTINCT FROM NEW.afiliados_update_email_sent_at THEN
    NEW.afiliados_update_email_sent_at := OLD.afiliados_update_email_sent_at;
  END IF;
  IF OLD.affiliate_email_sent_at IS DISTINCT FROM NEW.affiliate_email_sent_at THEN
    NEW.affiliate_email_sent_at := OLD.affiliate_email_sent_at;
  END IF;
  IF OLD.youtube_email_sent_at IS DISTINCT FROM NEW.youtube_email_sent_at THEN
    NEW.youtube_email_sent_at := OLD.youtube_email_sent_at;
  END IF;
  IF OLD.news_email_sent_at IS DISTINCT FROM NEW.news_email_sent_at THEN
    NEW.news_email_sent_at := OLD.news_email_sent_at;
  END IF;
  IF OLD.promo_email_sent_at IS DISTINCT FROM NEW.promo_email_sent_at THEN
    NEW.promo_email_sent_at := OLD.promo_email_sent_at;
  END IF;
  IF OLD.maintenance_email_sent_at IS DISTINCT FROM NEW.maintenance_email_sent_at THEN
    NEW.maintenance_email_sent_at := OLD.maintenance_email_sent_at;
  END IF;
  
  RETURN NEW;
END;
$function$;