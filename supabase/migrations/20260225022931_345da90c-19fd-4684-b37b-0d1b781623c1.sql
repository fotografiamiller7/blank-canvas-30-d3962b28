-- Drop the existing policy that only allows authenticated users
DROP POLICY "Authenticated users can download extensions" ON storage.objects;

-- Create a new policy that allows public (anon + authenticated) access
CREATE POLICY "Public can download extensions"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'extensions');