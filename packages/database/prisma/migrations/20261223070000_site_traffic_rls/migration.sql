-- Anyone may record a visit or install. Counts are read through a definer function
-- so the admin page does not depend on the request role reaching the table policy.
DROP POLICY IF EXISTS site_visit_access ON "SiteVisit";
DROP POLICY IF EXISTS site_visit_insert ON "SiteVisit";
DROP POLICY IF EXISTS site_visit_read ON "SiteVisit";
CREATE POLICY site_visit_insert ON "SiteVisit"
  FOR INSERT
  WITH CHECK (true);
CREATE POLICY site_visit_read ON "SiteVisit"
  FOR SELECT
  USING (app_is_admin());

DROP POLICY IF EXISTS app_install_access ON "AppInstall";
DROP POLICY IF EXISTS app_install_insert ON "AppInstall";
DROP POLICY IF EXISTS app_install_read ON "AppInstall";
CREATE POLICY app_install_insert ON "AppInstall"
  FOR INSERT
  WITH CHECK (true);
CREATE POLICY app_install_read ON "AppInstall"
  FOR SELECT
  USING (app_is_admin());

CREATE OR REPLACE FUNCTION app_site_traffic_stats(p_month_start text, p_month_end text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'visitTotal', (SELECT count(DISTINCT "visitorId") FROM "SiteVisit"),
    'visitLastMonth', (
      SELECT count(DISTINCT "visitorId")
      FROM "SiteVisit"
      WHERE day >= p_month_start AND day <= p_month_end
    ),
    'installTotal', (SELECT count(*) FROM "AppInstall"),
    'installLastMonth', (
      SELECT count(*)
      FROM "AppInstall"
      WHERE day >= p_month_start AND day <= p_month_end
    ),
    'visitsByDay', COALESCE((
      SELECT jsonb_object_agg(day, n)
      FROM (SELECT day, count(*)::int AS n FROM "SiteVisit" GROUP BY day) s
    ), '{}'::jsonb),
    'installsByDay', COALESCE((
      SELECT jsonb_object_agg(day, n)
      FROM (SELECT day, count(*)::int AS n FROM "AppInstall" GROUP BY day) s
    ), '{}'::jsonb)
  );
$$;

REVOKE ALL ON FUNCTION app_site_traffic_stats(text, text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION app_record_site_visit(p_id text, p_visitor_id text, p_day text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO "SiteVisit" ("id", "visitorId", "day")
  VALUES (p_id, p_visitor_id, p_day)
  ON CONFLICT ("visitorId", "day") DO NOTHING;
$$;

CREATE OR REPLACE FUNCTION app_record_app_install(p_id text, p_visitor_id text, p_source text, p_day text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO "AppInstall" ("id", "visitorId", "source", "day")
  VALUES (p_id, p_visitor_id, p_source, p_day)
  ON CONFLICT ("visitorId") DO NOTHING;
$$;

REVOKE ALL ON FUNCTION app_record_site_visit(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION app_record_app_install(text, text, text, text) FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tabibee_app') THEN
    GRANT EXECUTE ON FUNCTION app_site_traffic_stats(text, text) TO tabibee_app;
    GRANT EXECUTE ON FUNCTION app_record_site_visit(text, text, text) TO tabibee_app;
    GRANT EXECUTE ON FUNCTION app_record_app_install(text, text, text, text) TO tabibee_app;
  END IF;
END $$;
