
-- 1. Create user_projects table
CREATE TABLE public.user_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  project_id text NOT NULL,
  first_seen_at timestamptz DEFAULT now(),
  last_seen_at timestamptz DEFAULT now(),
  UNIQUE(user_id, project_id)
);

ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;

-- Admin-only read access
CREATE POLICY "Admins can read user_projects"
  ON public.user_projects FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- No direct client insert/update/delete (managed via RPC only)

-- 2. Create track_project_usage RPC
CREATE OR REPLACE FUNCTION public.track_project_usage(chave_token text, p_project_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  key_record RECORD;
  existing_owner_id uuid;
  existing_owner_name text;
BEGIN
  -- Validate inputs
  IF chave_token IS NULL OR p_project_id IS NULL OR trim(p_project_id) = '' THEN
    RETURN json_build_object('fraud_detected', false, 'error', 'invalid_input');
  END IF;

  -- Find the key and its owner
  SELECT k.user_id, k.type INTO key_record
  FROM keys k WHERE k.key = chave_token;

  IF NOT FOUND THEN
    RETURN json_build_object('fraud_detected', false, 'error', 'key_not_found');
  END IF;

  -- Check if this project_id is already registered to a DIFFERENT user
  SELECT up.user_id INTO existing_owner_id
  FROM user_projects up
  WHERE up.project_id = p_project_id
    AND up.user_id != key_record.user_id
  LIMIT 1;

  IF existing_owner_id IS NOT NULL THEN
    -- Fraud detected: this project belongs to another user
    -- Mark current user as reward_blocked
    UPDATE profiles SET reward_blocked = true WHERE id = key_record.user_id;

    SELECT username INTO existing_owner_name FROM profiles WHERE id = existing_owner_id;

    RETURN json_build_object(
      'fraud_detected', true,
      'original_owner_id', existing_owner_id,
      'original_owner_name', COALESCE(existing_owner_name, 'unknown')
    );
  END IF;

  -- No fraud: upsert the project record
  INSERT INTO user_projects (user_id, project_id)
  VALUES (key_record.user_id, p_project_id)
  ON CONFLICT (user_id, project_id)
  DO UPDATE SET last_seen_at = now();

  RETURN json_build_object('fraud_detected', false);
END;
$$;
