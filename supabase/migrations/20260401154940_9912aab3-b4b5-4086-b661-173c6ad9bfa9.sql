-- Ensure withdrawal_requests has a proper foreign key to profiles
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'withdrawal_requests_user_id_fkey'
    ) THEN
        ALTER TABLE public.withdrawal_requests 
        ADD CONSTRAINT withdrawal_requests_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES public.profiles(id);
    END IF;
END $$;

-- Add cached email and username to withdrawal_requests for admin panel performance
ALTER TABLE public.withdrawal_requests 
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS username TEXT;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user_id ON public.withdrawal_requests(user_id);

-- Fix user_roles table
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Add unique constraint to prevent duplicate roles for the same user
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'user_roles_user_id_role_key'
    ) THEN
        ALTER TABLE public.user_roles 
        ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);
    END IF;
END $$;

-- Policies for user_roles
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'user_roles' AND policyname = 'Admins can manage roles'
    ) THEN
        CREATE POLICY "Admins can manage roles" 
        ON public.user_roles 
        FOR ALL 
        USING (
            EXISTS (
                SELECT 1 FROM public.user_roles ur 
                WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
            )
        );
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'user_roles' AND policyname = 'Users can see their own roles'
    ) THEN
        CREATE POLICY "Users can see their own roles" 
        ON public.user_roles 
        FOR SELECT 
        USING (auth.uid() = user_id);
    END IF;
END $$;

-- Ensure withdrawal_requests has proper admin policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'withdrawal_requests' AND policyname = 'Admins can view all withdrawals'
    ) THEN
        CREATE POLICY "Admins can view all withdrawals" 
        ON public.withdrawal_requests 
        FOR SELECT 
        USING (
            EXISTS (
                SELECT 1 FROM public.user_roles 
                WHERE user_id = auth.uid() AND role = 'admin'
            )
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'withdrawal_requests' AND policyname = 'Admins can update all withdrawals'
    ) THEN
        CREATE POLICY "Admins can update all withdrawals" 
        ON public.withdrawal_requests 
        FOR UPDATE 
        USING (
            EXISTS (
                SELECT 1 FROM public.user_roles 
                WHERE user_id = auth.uid() AND role = 'admin'
            )
        );
    END IF;
END $$;
