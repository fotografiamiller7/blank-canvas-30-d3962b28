
CREATE OR REPLACE FUNCTION public.check_all_projects_fraud(p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  rec RECORD;
  fraud_found boolean := false;
  banned_count integer := 0;
  linked_user_ids uuid[];
  all_fraudulent_ids uuid[];
BEGIN
  -- Check if user is already banned
  IF EXISTS (SELECT 1 FROM profiles WHERE id = p_user_id AND banned = true) THEN
    RETURN json_build_object('fraud_detected', false, 'already_banned', true);
  END IF;

  -- Find any project of this user that is also used by another user
  FOR rec IN
    SELECT up1.project_id, up2.user_id AS other_user_id
    FROM user_projects up1
    JOIN user_projects up2 ON up1.project_id = up2.project_id AND up2.user_id != up1.user_id
    WHERE up1.user_id = p_user_id
    LIMIT 1
  LOOP
    fraud_found := true;

    -- 1. Ban both users
    UPDATE profiles
    SET banned = true,
        banned_reason = 'Projeto compartilhado detectado',
        reward_blocked = true
    WHERE id IN (p_user_id, rec.other_user_id)
      AND banned = false;

    GET DIAGNOSTICS banned_count = ROW_COUNT;

    -- 2. Invalidate all active keys of both users
    UPDATE keys
    SET expires_at = now()
    WHERE user_id IN (p_user_id, rec.other_user_id)
      AND (expires_at IS NULL OR expires_at > now());

    -- 3. Ban linked accounts by device fingerprint
    SELECT array_agg(DISTINCT dr2.user_id) INTO linked_user_ids
    FROM device_registrations dr2
    WHERE dr2.device_fingerprint IN (
      SELECT dr.device_fingerprint
      FROM device_registrations dr
      WHERE dr.user_id IN (p_user_id, rec.other_user_id)
        AND dr.device_fingerprint IS NOT NULL
    )
    AND dr2.user_id != p_user_id
    AND dr2.user_id != rec.other_user_id;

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
