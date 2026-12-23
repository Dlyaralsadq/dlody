-- CreateTable
CREATE TABLE IF NOT EXISTS "SiteVisit" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AppInstall" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppInstall_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "SiteVisit_visitorId_day_key" ON "SiteVisit"("visitorId", "day");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SiteVisit_day_idx" ON "SiteVisit"("day");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AppInstall_visitorId_key" ON "AppInstall"("visitorId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AppInstall_day_idx" ON "AppInstall"("day");

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tabibee_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "SiteVisit" TO tabibee_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "AppInstall" TO tabibee_app;
  END IF;
END $$;

ALTER TABLE "SiteVisit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SiteVisit" FORCE ROW LEVEL SECURITY;
ALTER TABLE "AppInstall" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AppInstall" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS site_visit_access ON "SiteVisit";
CREATE POLICY site_visit_access ON "SiteVisit"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());

DROP POLICY IF EXISTS app_install_access ON "AppInstall";
CREATE POLICY app_install_access ON "AppInstall"
  FOR ALL
  USING (app_is_admin())
  WITH CHECK (app_is_admin());
