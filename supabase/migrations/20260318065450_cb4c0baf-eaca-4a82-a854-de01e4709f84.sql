
-- Deny all client-side access to phone_verifications (only edge functions with service role need access)
CREATE POLICY "Deny all select on phone_verifications"
ON public.phone_verifications
FOR SELECT
TO public
USING (false);

CREATE POLICY "Deny all insert on phone_verifications"
ON public.phone_verifications
FOR INSERT
TO public
WITH CHECK (false);

CREATE POLICY "Deny all update on phone_verifications"
ON public.phone_verifications
FOR UPDATE
TO public
USING (false);

CREATE POLICY "Deny all delete on phone_verifications"
ON public.phone_verifications
FOR DELETE
TO public
USING (false);
