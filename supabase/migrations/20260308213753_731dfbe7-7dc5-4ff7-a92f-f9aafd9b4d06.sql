
-- 1. Create audit log table
CREATE TABLE public.fraud_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  trigger_source text NOT NULL, -- 'track_project_usage' or 'check_all_projects_fraud'
  trigger_user_id uuid NOT NULL,
  shared_project_id text,
  other_user_id uuid,
  banned_user_ids uuid[] NOT NULL DEFAULT '{}',
  banned_count integer NOT NULL DEFAULT 0,
  details jsonb DEFAULT '{}'
);

-- RLS: only admins can read
ALTER TABLE public.fraud_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read fraud_audit_log"
  ON public.fraud_audit_log FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- No direct insert/update/delete from clients
CREATE POLICY "No direct insert fraud_audit_log"
  ON public.fraud_audit_log FOR INSERT
  WITH CHECK (false);

-- 2. Update track_project_usage to log audit events
CREATE OR REPLACE FUNCTION public.track_project_usage(chave_token text, p_project_id text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  key_record RECORD;
  existing_owner_id uuid;
  existing_owner_name text;
  banned_count integer := 0;
  linked_user_ids uuid[];
  all_banned uuid[];
BEGIN
  IF chave_token IS NULL OR p_project_id IS NULL OR trim(p_project_id) = '' THEN
    RETURN json_build_object('fraud_detected', false, 'error', 'invalid_input');
  END IF;

  SELECT k.user_id, k.type INTO key_record
  FROM keys k WHERE k.key = chave_token;

  IF NOT FOUND THEN
    RETURN json_build_object('fraud_detected', false, 'error', 'key_not_found');
  END IF;

  SELECT up.user_id INTO existing_owner_id
  FROM user_projects up
  WHERE up.project_id = p_project_id
    AND up.user_id != key_record.user_id
  LIMIT 1;

  IF existing_owner_id IS NOT NULL THEN
    -- FRAUD DETECTED
    all_banned := ARRAY[key_record.user_id, existing_owner_id];

    UPDATE profiles
    SET banned = true, banned_reason = 'Projeto compartilhado detectado', reward_blocked = true
    WHERE id IN (key_record.user_id, existing_owner_id) AND banned = false;
    GET DIAGNOSTICS banned_count = ROW_COUNT;

    UPDATE keys SET expires_at = now()
    WHERE user_id IN (key_record.user_id, existing_owner_id)
      AND (expires_at IS NULL OR expires_at > now());

    -- Cascade by fingerprint
    SELECT array_agg(DISTINCT dr2.user_id) INTO linked_user_ids
    FROM device_registrations dr2
    WHERE dr2.device_fingerprint IN (
      SELECT dr.device_fingerprint FROM device_registrations dr
      WHERE dr.user_id IN (key_record.user_id, existing_owner_id) AND dr.device_fingerprint IS NOT NULL
    )
    AND dr2.user_id != key_record.user_id
    AND dr2.user_id != existing_owner_id;

    IF linked_user_ids IS NOT NULL AND array_length(linked_user_ids, 1) > 0 THEN
      UPDATE profiles SET banned = true, banned_reason = 'Dispositivo vinculado a fraude', reward_blocked = true
      WHERE id = ANY(linked_user_ids) AND banned = false;
      banned_count := banned_count + ROW_COUNT;

      UPDATE keys SET expires_at = now()
      WHERE user_id = ANY(linked_user_ids) AND (expires_at IS NULL OR expires_at > now());

      all_banned := all_banned || linked_user_ids;
    END IF;

    SELECT username INTO existing_owner_name FROM profiles WHERE id = existing_owner_id;

    -- Audit log
    INSERT INTO fraud_audit_log (trigger_source, trigger_user_id, shared_project_id, other_user_id, banned_user_ids, banned_count, details)
    VALUES (
      'track_project_usage',
      key_record.user_id,
      p_project_id,
      existing_owner_id,
      all_banned,
      banned_count,
      json_build_object('linked_by_fingerprint', COALESCE(linked_user_ids, ARRAY[]::uuid[]))
    );

    RETURN json_build_object(
      'fraud_detected', true,
      'original_owner_id', existing_owner_id,
      'original_owner_name', COALESCE(existing_owner_name, 'unknown'),
      'banned_count', banned_count
    );
  END IF;

  INSERT INTO user_projects (user_id, project_id)
  VALUES (key_record.user_id, p_project_id)
  ON CONFLICT (user_id, project_id) DO UPDATE SET last_seen_at = now();

  RETURN json_build_object('fraud_detected', false);
END;
$function$;

-- 3. Update check_all_projects_fraud to log audit events
CREATE OR REPLACE FUNCTION public.check_all_projects_fraud(p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  rec RECORD;
  banned_count integer := 0;
  linked_user_ids uuid[];
  all_banned uuid[];
BEGIN
  IF EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id AND banned = true) THEN
    RETURN json_build_object('fraud_detected', false, 'already_banned', true);
  END IF;

  FOR rec IN
    SELECT up1.project_id, up2.user_id AS other_user_id
    FROM user_projects up1
    JOIN user_projects up2 ON up1.project_id = up2.project_id AND up2.user_id != up1.user_id
    WHERE up1.user_id = p_user_id
    LIMIT 1
  LOOP
    all_banned := ARRAY[p_user_id, rec.other_user_id];

    UPDATE profiles SET banned = true, banned_reason = 'Projeto compartilhado detectado', reward_blocked = true
    WHERE id IN (p_user_id, rec.other_user_id) AND banned = false;
    GET DIAGNOSTICS banned_count = ROW_COUNT;

    UPDATE keys SET expires_at = now()
    WHERE user_id IN (p_user_id, rec.other_user_id) AND (expires_at IS NULL OR expires_at > now());

    SELECT array_agg(DISTINCT dr2.user_id) INTO linked_user_ids
    FROM device_registrations dr2
    WHERE dr2.device_fingerprint IN (
      SELECT dr.device_fingerprint FROM device_registrations dr
      WHERE dr.user_id IN (p_user_id, rec.other_user_id) AND dr.device_fingerprint IS NOT NULL
    )
    AND dr2.user_id != p_user_id
    AND dr2.user_id != rec.other_user_id;

    IF linked_user_ids IS NOT NULL AND array_length(linked_user_ids, 1) > 0 THEN
      UPDATE profiles SET banned = true, banned_reason = 'Dispositivo vinculado a fraude', reward_blocked = true
      WHERE id = ANY(linked_user_ids) AND banned = false;
      banned_count := banned_count + ROW_COUNT;

      UPDATE keys SET expires_at = now()
      WHERE user_id = ANY(linked_user_ids) AND (expires_at IS NULL OR expires_at > now());

      all_banned := all_banned || linked_user_ids;
    END IF;

    -- Audit log
    INSERT INTO fraud_audit_log (trigger_source, trigger_user_id, shared_project_id, other_user_id, banned_user_ids, banned_count, details)
    VALUES (
      'check_all_projects_fraud',
      p_user_id,
      rec.project_id,
      rec.other_user_id,
      all_banned,
      banned_count,
      json_build_object('linked_by_fingerprint', COALESCE(linked_user_ids, ARRAY[]::uuid[]))
    );

    RETURN json_build_object(
      'fraud_detected', true,
      'shared_project', rec.project_id,
      'other_user_id', rec.other_user_id,
      'banned_count', banned_count
    );
  END LOOP;

  RETURN json_build_object('fraud_detected', false);
END;
$function$;
