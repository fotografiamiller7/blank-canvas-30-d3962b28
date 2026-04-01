
-- Fix search_path for the two new helper functions
CREATE OR REPLACE FUNCTION public.is_gibberish_username(uname text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  clean text;
  vowel_count int;
  ratio numeric;
BEGIN
  IF uname IS NULL OR length(uname) < 3 THEN RETURN false; END IF;
  clean := regexp_replace(lower(uname), '[^a-z]', '', 'g');
  IF length(clean) < 3 THEN RETURN false; END IF;
  vowel_count := length(regexp_replace(clean, '[^aeiou]', '', 'g'));
  ratio := vowel_count::numeric / length(clean)::numeric;
  IF ratio < 0.15 AND length(clean) >= 4 THEN RETURN true; END IF;
  IF length(clean) <= 6 AND vowel_count <= 1 THEN RETURN true; END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_random_alphanumeric(uname text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  clean text;
  digit_count int;
  letter_count int;
  vowel_count int;
BEGIN
  IF uname IS NULL OR length(uname) < 6 THEN RETURN false; END IF;
  clean := lower(trim(uname));
  IF clean !~ '^[a-z0-9]+$' THEN RETURN false; END IF;
  digit_count := length(regexp_replace(clean, '[^0-9]', '', 'g'));
  letter_count := length(regexp_replace(clean, '[^a-z]', '', 'g'));
  IF digit_count >= 2 AND letter_count >= 2 THEN
    vowel_count := length(regexp_replace(regexp_replace(clean, '[^a-z]', '', 'g'), '[^aeiou]', '', 'g'));
    IF vowel_count::numeric / GREATEST(letter_count, 1)::numeric < 0.25 THEN RETURN true; END IF;
  END IF;
  RETURN false;
END;
$$;
