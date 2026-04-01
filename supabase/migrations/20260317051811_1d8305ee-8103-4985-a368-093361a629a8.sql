
-- Clear referred_by references pointing to banned users' affiliate codes
UPDATE profiles SET referred_by = NULL
WHERE referred_by IN (SELECT affiliate_code FROM profiles WHERE banned = true AND affiliate_code IS NOT NULL);

-- Now delete banned profiles (related records already deleted in previous migration)
DELETE FROM profiles WHERE banned = true;
