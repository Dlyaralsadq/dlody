-- Row lock. The application sets app.user_id and app.role on the same
-- connection, inside the same transaction, before every query.
-- Secretary accounts use User.linkedDoctorId and see only that clinic.
-- The database owner still bypasses this lock. The app connects as tabibee_app.

CREATE OR REPLACE FUNCTION app_user_id() RETURNS text
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '')
$$;

CREATE OR REPLACE FUNCTION app_role() RETURNS text
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT COALESCE(NULLIF(current_setting('app.role', true), ''), 'public')
$$;

CREATE OR REPLACE FUNCTION app_is_admin() RETURNS boolean
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT app_role() IN ('admin', 'superadmin', 'system')
$$;

-- Definer so clinic lookup does not recurse through row policies.
-- Returns the caller's own clinic only: the doctor row, or the secretary's linked doctor.
CREATE OR REPLACE FUNCTION app_clinic_ids() RETURNS SETOF text
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id FROM "Doctor" d WHERE d."userId" = app_user_id()
  UNION
  SELECT u."linkedDoctorId" FROM "User" u
  WHERE u.id = app_user_id()
    AND u.role = 'secretary'
    AND u."linkedDoctorId" IS NOT NULL
$$;

REVOKE ALL ON FUNCTION app_clinic_ids() FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tabibee_app') THEN
    GRANT USAGE ON SCHEMA public TO tabibee_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO tabibee_app;
    GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO tabibee_app;
    GRANT EXECUTE ON FUNCTION app_user_id() TO tabibee_app;
    GRANT EXECUTE ON FUNCTION app_role() TO tabibee_app;
    GRANT EXECUTE ON FUNCTION app_is_admin() TO tabibee_app;
    GRANT EXECUTE ON FUNCTION app_clinic_ids() TO tabibee_app;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tabibee_app') THEN
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO tabibee_app';
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO tabibee_app';
  END IF;
END $$;

-- User: own row, clinic secretaries, and people who appear on public posts.
DROP POLICY IF EXISTS user_read ON "User";
CREATE POLICY user_read ON "User"
  FOR SELECT
  USING (
    app_is_admin()
    OR id = app_user_id()
    OR ("role" = 'secretary' AND "linkedDoctorId" IN (SELECT app_clinic_ids()))
    OR (
      "role" = 'secretary'
      AND "isActive" = true
      AND "linkedDoctorId" IN (
        SELECT d.id FROM "Doctor" d
        WHERE d."isActive" = true
          AND (d."intakeStatus" IS NULL OR d."intakeStatus" = 'live')
      )
    )
    OR id IN (
      SELECT "patientId" FROM "PostComment"
      UNION SELECT "patientId" FROM "PostLike"
      UNION SELECT "patientId" FROM "DoctorFollow"
      UNION SELECT "patientId" FROM "DoctorRating"
      UNION SELECT "patientId" FROM "SavedPost"
    )
  );

DROP POLICY IF EXISTS user_write ON "User";
CREATE POLICY user_write ON "User"
  FOR ALL
  USING (
    app_is_admin()
    OR (id = app_user_id() AND "role" = app_role())
    OR ("role" = 'secretary' AND "linkedDoctorId" IN (SELECT app_clinic_ids()))
  )
  WITH CHECK (
    app_is_admin()
    OR (id = app_user_id() AND "role" = app_role())
    OR ("role" = 'secretary' AND "linkedDoctorId" IN (SELECT app_clinic_ids()))
  );

DROP POLICY IF EXISTS reset_token_system ON "PasswordResetToken";
CREATE POLICY reset_token_system ON "PasswordResetToken"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS contact_token_system ON "ContactVerificationToken";
CREATE POLICY contact_token_system ON "ContactVerificationToken"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS specialty_read ON "Specialty";
CREATE POLICY specialty_read ON "Specialty"
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS specialty_write ON "Specialty";
CREATE POLICY specialty_write ON "Specialty"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS doctor_read ON "Doctor";
CREATE POLICY doctor_read ON "Doctor"
  FOR SELECT
  USING (
    app_is_admin()
    OR "userId" = app_user_id()
    OR id IN (SELECT app_clinic_ids())
    OR ("isActive" = true AND ("intakeStatus" IS NULL OR "intakeStatus" = 'live'))
  );

DROP POLICY IF EXISTS doctor_write ON "Doctor";
CREATE POLICY doctor_write ON "Doctor"
  FOR ALL
  USING (
    app_is_admin()
    OR "userId" = app_user_id()
    OR id IN (SELECT app_clinic_ids())
  )
  WITH CHECK (
    app_is_admin()
    OR "userId" = app_user_id()
    OR id IN (SELECT app_clinic_ids())
  );

DROP POLICY IF EXISTS post_read ON "Post";
CREATE POLICY post_read ON "Post" FOR SELECT USING (true);
DROP POLICY IF EXISTS post_write ON "Post";
CREATE POLICY post_write ON "Post"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS follow_read ON "DoctorFollow";
CREATE POLICY follow_read ON "DoctorFollow" FOR SELECT USING (true);
DROP POLICY IF EXISTS follow_write ON "DoctorFollow";
CREATE POLICY follow_write ON "DoctorFollow"
  FOR ALL
  USING (app_is_admin() OR "patientId" = app_user_id())
  WITH CHECK (app_is_admin() OR "patientId" = app_user_id());

DROP POLICY IF EXISTS like_read ON "PostLike";
CREATE POLICY like_read ON "PostLike" FOR SELECT USING (true);
DROP POLICY IF EXISTS like_write ON "PostLike";
CREATE POLICY like_write ON "PostLike"
  FOR ALL
  USING (app_is_admin() OR "patientId" = app_user_id())
  WITH CHECK (app_is_admin() OR "patientId" = app_user_id());

DROP POLICY IF EXISTS comment_read ON "PostComment";
CREATE POLICY comment_read ON "PostComment" FOR SELECT USING (true);
DROP POLICY IF EXISTS comment_write ON "PostComment";
CREATE POLICY comment_write ON "PostComment"
  FOR ALL
  USING (
    app_is_admin()
    OR "patientId" = app_user_id()
    OR "postId" IN (SELECT p.id FROM "Post" p WHERE p."doctorId" IN (SELECT app_clinic_ids()))
  )
  WITH CHECK (
    app_is_admin()
    OR "patientId" = app_user_id()
    OR "postId" IN (SELECT p.id FROM "Post" p WHERE p."doctorId" IN (SELECT app_clinic_ids()))
  );

DROP POLICY IF EXISTS saved_read ON "SavedPost";
CREATE POLICY saved_read ON "SavedPost" FOR SELECT USING (true);
DROP POLICY IF EXISTS saved_write ON "SavedPost";
CREATE POLICY saved_write ON "SavedPost"
  FOR ALL
  USING (app_is_admin() OR "patientId" = app_user_id())
  WITH CHECK (app_is_admin() OR "patientId" = app_user_id());

DROP POLICY IF EXISTS rating_read ON "DoctorRating";
CREATE POLICY rating_read ON "DoctorRating" FOR SELECT USING (true);
DROP POLICY IF EXISTS rating_write ON "DoctorRating";
CREATE POLICY rating_write ON "DoctorRating"
  FOR ALL
  USING (app_is_admin() OR "patientId" = app_user_id())
  WITH CHECK (app_is_admin() OR "patientId" = app_user_id());

DROP POLICY IF EXISTS story_read ON "DoctorStory";
CREATE POLICY story_read ON "DoctorStory" FOR SELECT USING (true);
DROP POLICY IF EXISTS story_write ON "DoctorStory";
CREATE POLICY story_write ON "DoctorStory"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

-- Clinic rows: the doctor and the secretary linked to that same doctor.
DROP POLICY IF EXISTS patient_access ON "Patient";
CREATE POLICY patient_access ON "Patient"
  FOR ALL
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "linkedUserId" = app_user_id()
  )
  WITH CHECK (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "linkedUserId" = app_user_id()
  );

DROP POLICY IF EXISTS document_access ON "PatientDocument";
CREATE POLICY document_access ON "PatientDocument"
  FOR ALL
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientId" IN (SELECT p.id FROM "Patient" p WHERE p."linkedUserId" = app_user_id())
  )
  WITH CHECK (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientId" IN (SELECT p.id FROM "Patient" p WHERE p."linkedUserId" = app_user_id())
  );

DROP POLICY IF EXISTS note_access ON "ClinicalNote";
CREATE POLICY note_access ON "ClinicalNote"
  FOR ALL
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientId" IN (SELECT p.id FROM "Patient" p WHERE p."linkedUserId" = app_user_id())
  )
  WITH CHECK (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
  );

DROP POLICY IF EXISTS diagnosis_access ON "PatientDiagnosis";
CREATE POLICY diagnosis_access ON "PatientDiagnosis"
  FOR ALL
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientId" IN (SELECT p.id FROM "Patient" p WHERE p."linkedUserId" = app_user_id())
  )
  WITH CHECK (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
  );

DROP POLICY IF EXISTS appointment_access ON "Appointment";
CREATE POLICY appointment_access ON "Appointment"
  FOR ALL
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientId" IN (SELECT p.id FROM "Patient" p WHERE p."linkedUserId" = app_user_id())
  )
  WITH CHECK (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientId" IN (SELECT p.id FROM "Patient" p WHERE p."linkedUserId" = app_user_id())
  );

DROP POLICY IF EXISTS notice_access ON "SecretaryNotice";
CREATE POLICY notice_access ON "SecretaryNotice"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS clinic_message_access ON "ClinicMessage";
CREATE POLICY clinic_message_access ON "ClinicMessage"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS clinic_read_access ON "ClinicMessageRead";
CREATE POLICY clinic_read_access ON "ClinicMessageRead"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS message_access ON "Message";
CREATE POLICY message_access ON "Message"
  FOR ALL
  USING (app_is_admin() OR "fromUserId" = app_user_id() OR "toUserId" = app_user_id())
  WITH CHECK (app_is_admin() OR "fromUserId" = app_user_id() OR "toUserId" = app_user_id());

DROP POLICY IF EXISTS subscription_access ON "DoctorSubscription";
CREATE POLICY subscription_access ON "DoctorSubscription"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS order_access ON "SubscriptionOrder";
CREATE POLICY order_access ON "SubscriptionOrder"
  FOR ALL
  USING (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()))
  WITH CHECK (app_is_admin() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS stored_read ON "StoredObject";
CREATE POLICY stored_read ON "StoredObject"
  FOR SELECT
  USING (
    app_is_admin()
    OR "key" LIKE 'uploads/posts/%'
    OR "key" LIKE 'uploads/stories/%'
    OR "key" LIKE 'uploads/avatars/%'
  );

DROP POLICY IF EXISTS stored_write ON "StoredObject";
CREATE POLICY stored_write ON "StoredObject"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS rate_limit_system ON "AuthRateLimit";
CREATE POLICY rate_limit_system ON "AuthRateLimit"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS visit_access ON "PlatformVisit";
CREATE POLICY visit_access ON "PlatformVisit"
  FOR ALL
  USING (app_is_admin() OR "userId" = app_user_id())
  WITH CHECK (app_is_admin() OR "userId" = app_user_id());

DROP POLICY IF EXISTS page_view_read ON "DoctorPageView";
CREATE POLICY page_view_read ON "DoctorPageView"
  FOR SELECT
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "viewerId" = app_user_id()
  );

DROP POLICY IF EXISTS page_view_write ON "DoctorPageView";
CREATE POLICY page_view_write ON "DoctorPageView"
  FOR ALL
  USING (app_is_admin() OR "viewerId" = app_user_id())
  WITH CHECK (app_is_admin() OR "viewerId" = app_user_id() OR "doctorId" IN (SELECT app_clinic_ids()));

DROP POLICY IF EXISTS settings_read ON "PlatformSettings";
CREATE POLICY settings_read ON "PlatformSettings" FOR SELECT USING (true);
DROP POLICY IF EXISTS settings_write ON "PlatformSettings";
CREATE POLICY settings_write ON "PlatformSettings"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS referral_access ON "DoctorReferral";
CREATE POLICY referral_access ON "DoctorReferral"
  FOR ALL
  USING (
    app_is_admin()
    OR "fromDoctorId" IN (SELECT app_clinic_ids())
    OR "toDoctorId" IN (SELECT app_clinic_ids())
    OR "linkedPatientUserId" = app_user_id()
  )
  WITH CHECK (
    app_is_admin()
    OR "fromDoctorId" IN (SELECT app_clinic_ids())
    OR "toDoctorId" IN (SELECT app_clinic_ids())
    OR "linkedPatientUserId" = app_user_id()
  );

DROP POLICY IF EXISTS family_access ON "FamilyMember";
CREATE POLICY family_access ON "FamilyMember"
  FOR ALL
  USING (app_is_admin() OR "ownerUserId" = app_user_id())
  WITH CHECK (app_is_admin() OR "ownerUserId" = app_user_id());

DROP POLICY IF EXISTS lab_access ON "PatientLabReading";
CREATE POLICY lab_access ON "PatientLabReading"
  FOR ALL
  USING (app_is_admin() OR "userId" = app_user_id())
  WITH CHECK (app_is_admin() OR "userId" = app_user_id());

DROP POLICY IF EXISTS waitlist_access ON "AppointmentWaitlist";
CREATE POLICY waitlist_access ON "AppointmentWaitlist"
  FOR ALL
  USING (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientUserId" = app_user_id()
  )
  WITH CHECK (
    app_is_admin()
    OR "doctorId" IN (SELECT app_clinic_ids())
    OR "patientUserId" = app_user_id()
  );

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'User', 'PasswordResetToken', 'ContactVerificationToken', 'Specialty', 'Doctor',
    'Post', 'DoctorFollow', 'PostLike', 'PostComment', 'SavedPost', 'DoctorRating',
    'DoctorStory', 'Patient', 'PatientDocument', 'ClinicalNote', 'PatientDiagnosis',
    'Appointment', 'SecretaryNotice', 'ClinicMessage', 'ClinicMessageRead', 'Message',
    'DoctorSubscription', 'SubscriptionOrder', 'StoredObject', 'AuthRateLimit',
    'PlatformVisit', 'DoctorPageView', 'PlatformSettings', 'DoctorReferral',
    'FamilyMember', 'PatientLabReading', 'AppointmentWaitlist'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;
