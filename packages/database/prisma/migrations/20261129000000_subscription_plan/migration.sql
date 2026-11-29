-- Add plan field to DoctorSubscription
-- "basic" = $10/month (map + posts + profile visibility)
-- "full"  = IQD plan  (full clinic management + all basic features)
-- Existing subscriptions default to "full" to preserve current behaviour.

ALTER TABLE "DoctorSubscription"
  ADD COLUMN IF NOT EXISTS "plan" TEXT NOT NULL DEFAULT 'full';
