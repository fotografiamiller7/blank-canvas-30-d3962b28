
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
  all_fraud_user_ids uuid[];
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
    -- === FRAUD DETECTED ===
    -- Both users are involved: the current user AND the original project owner

    -- 1. Ban BOTH the fraudulent user and the original owner
    UPDATE profiles
    SET banned = true,
        banned_reason = 'Projeto compartilhado detectado',
        reward_blocked = true
    WHERE id IN (key_record.user_id, existing_owner_id)
      AND banned = false;

    GET DIAGNOSTICS banned_count = ROW_COUNT;

    -- 2. Invalidate all active keys of BOTH users
    UPDATE keys
    SET expires_at = now()
    WHERE user_id IN (key_record.user_id, existing_owner_id)
      AND (expires_at IS NULL OR expires_at > now());

    -- 3. Find and ban linked accounts by device fingerprint (for both users)
    SELECT array_agg(DISTINCT dr2.user_id) INTO linked_user_ids
    FROM device_registrations dr2
    WHERE dr2.device_fingerprint IN (
      SELECT dr.device_fingerprint
      FROM device_registrations dr
      WHERE dr.user_id IN (key_record.user_id, existing_owner_id)
        AND dr.device_fingerprint IS NOT NULL
    )
    AND dr2.user_id != key_record.user_id
    AND dr2.user_id != existing_owner_id;

    IF linked_user_ids IS NOT NULL AND array_length(linked_user_ids, 1) > 0 THEN
      UPDATE profiles
      SET banned = true,
          banned_reason = 'Dispositivo vinculado a fraude',
          reward_blocked = true
      WHERE id = ANY(linked_user_ids)
        AND banned = false;

      banned_count := banned_count + ROW_COUNT;

      UPDATE keys
      SET expires_at = now()
      WHERE user_id = ANY(linked_user_ids)
        AND (expires_at IS NULL OR expires_at > now());
    END IF;

    SELECT username INTO existing_owner_name FROM profiles WHERE id = existing_owner_id;

    RETURN json_build_object(
      'fraud_detected', true,
      'original_owner_id', existing_owner_id,
      'original_owner_name', COALESCE(existing_owner_name, 'unknown'),
      'banned_count', banned_count
    );
  END IF;

  INSERT INTO user_projects (user_id, project_id)
  VALUES (key_record.user_id, p_project_id)
  ON CONFLICT (user_id, project_id)
  DO UPDATE SET last_seen_at = now();

  RETURN json_build_object('fraud_detected', false);
END;
$function$;
