-- Add columns if they don't exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS commission_balance NUMERIC DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_earned_commissions NUMERIC DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_withdrawn_commissions NUMERIC DEFAULT 0;

-- Populate is_admin from user_roles
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
        UPDATE public.profiles p
        SET is_admin = true
        FROM public.user_roles ur
        WHERE p.id = ur.user_id AND ur.role = 'admin';
    END IF;
END $$;

-- Function to calculate and update commission data for a single user
CREATE OR REPLACE FUNCTION public.update_profile_commission_data_by_user(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_earned NUMERIC;
  v_withdrawn NUMERIC;
BEGIN
  -- Calculate earned commissions
  SELECT COALESCE(SUM(amount), 0)
  INTO v_earned
  FROM public.withdrawal_requests
  WHERE user_id = p_user_id AND type = 'credit';

  -- Calculate withdrawn commissions
  SELECT COALESCE(SUM(amount), 0)
  INTO v_withdrawn
  FROM public.withdrawal_requests
  WHERE user_id = p_user_id 
    AND type = 'withdrawal' 
    AND status IN ('pending', 'approved', 'completed', 'paid');

  UPDATE public.profiles
  SET total_earned_commissions = v_earned,
      total_withdrawn_commissions = v_withdrawn,
      commission_balance = v_earned - v_withdrawn,
      updated_at = now()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to handle trigger for commission updates
CREATE OR REPLACE FUNCTION public.handle_commission_data_update()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.update_profile_commission_data_by_user(OLD.user_id);
    RETURN OLD;
  ELSE
    PERFORM public.update_profile_commission_data_by_user(NEW.user_id);
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to update commission data on any change to withdrawal_requests
DROP TRIGGER IF EXISTS tr_update_commission_balance ON public.withdrawal_requests;
DROP TRIGGER IF EXISTS tr_update_commission_data ON public.withdrawal_requests;
CREATE TRIGGER tr_update_commission_data
AFTER INSERT OR UPDATE OR DELETE ON public.withdrawal_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_commission_data_update();

-- Initial sync for all users
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id FROM public.profiles LOOP
    PERFORM public.update_profile_commission_data_by_user(r.id);
  END LOOP;
END $$;