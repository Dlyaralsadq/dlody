-- Pre-launch doctor applications stay off the map until an admin launches them.
ALTER TABLE "Doctor" ADD COLUMN "intakeStatus" TEXT;
ALTER TABLE "Doctor" ADD COLUMN "launchNotifiedAt" TIMESTAMP(3);

ALTER TABLE "PlatformSettings" ADD COLUMN "doctorLaunchAt" TIMESTAMP(3);

CREATE INDEX "Doctor_intakeStatus_idx" ON "Doctor"("intakeStatus");
