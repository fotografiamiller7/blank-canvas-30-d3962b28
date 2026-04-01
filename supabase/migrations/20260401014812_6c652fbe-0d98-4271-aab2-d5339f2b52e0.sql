-- Add is_admin column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Add commission_balance column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS commission_balance NUMERIC DEFAULT 0;

-- Populate is_admin from user_roles
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
        UPDATE public.profiles p
        SET is_admin = ur.role = 'admin'
        FROM public.user_roles ur
        WHERE p.id = ur.user_id;
    END IF;
END $$;

-- Function to calculate and update commission balance for a single user
CREATE OR REPLACE FUNCTION public.update_profile_commission_balance_by_user(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_balance NUMERIC;
BEGIN
  -- Calculate balance from withdrawal_requests
  SELECT 
    COALESCE(SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END), 0) -
    COALESCE(SUM(CASE WHEN type = 'withdrawal' AND status IN ('pending', 'approved', 'completed', 'paid') THEN amount ELSE 0 END), 0)
  INTO v_balance
  FROM public.withdrawal_requests
  WHERE user_id = p_user_id;

  UPDATE public.profiles
  SET commission_balance = v_balance,
      updated_at = now()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to handle trigger for commission balance updates
CREATE OR REPLACE FUNCTION public.handle_commission_balance_update()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.user_id IS NOT NULL THEN
      PERFORM public.update_profile_commission_balance_by_user(OLD.user_id);
    END IF;
    RETURN OLD;
  ELSE
    IF NEW.user_id IS NOT NULL THEN
      PERFORM public.update_profile_commission_balance_by_user(NEW.user_id);
    END IF;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to update commission balance on any change to withdrawal_requests
DROP TRIGGER IF EXISTS tr_update_commission_balance ON public.withdrawal_requests;
CREATE TRIGGER tr_update_commission_balance
AFTER INSERT OR UPDATE OR DELETE ON public.withdrawal_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_commission_balance_update();

-- Initial sync for all users
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id FROM public.profiles LOOP
    PERFORM public.update_profile_commission_balance_by_user(r.id);
  END LOOP;
END $$;