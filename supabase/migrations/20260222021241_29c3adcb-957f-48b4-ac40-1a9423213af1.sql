ALTER TABLE public.keys DROP CONSTRAINT keys_type_check;
ALTER TABLE public.keys ADD CONSTRAINT keys_type_check CHECK (type = ANY (ARRAY['test', 'basic', 'pro']));