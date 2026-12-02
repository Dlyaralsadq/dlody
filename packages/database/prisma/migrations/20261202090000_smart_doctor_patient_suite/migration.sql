ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emergencyToken" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_emergencyToken_key" ON "User"("emergencyToken");
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "allergies" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "chronicConditions" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "currentMedications" TEXT;

ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "freeFollowUpDays" INTEGER NOT NULL DEFAULT 14;
ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "delayMinutes" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "delayNote" TEXT;
ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "delayUpdatedAt" TIMESTAMP(3);
ALTER TABLE "Doctor" ADD COLUMN IF NOT EXISTS "rxTemplates" TEXT;

CREATE TABLE IF NOT EXISTS "DoctorReferral" (
  "id" TEXT NOT NULL,
  "fromDoctorId" TEXT NOT NULL,
  "toDoctorId" TEXT NOT NULL,
  "patientId" TEXT,
  "linkedPatientUserId" TEXT,
  "patientName" TEXT NOT NULL,
  "patientPhone" TEXT NOT NULL,
  "patientNationalId" TEXT,
  "urgency" TEXT NOT NULL DEFAULT 'routine',
  "reason" TEXT NOT NULL,
  "clinicalSummary" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "outcomeNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DoctorReferral_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DoctorReferral_fromDoctorId_fkey" FOREIGN KEY ("fromDoctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DoctorReferral_toDoctorId_fkey" FOREIGN KEY ("toDoctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "DoctorReferral_toDoctorId_status_createdAt_idx" ON "DoctorReferral"("toDoctorId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "DoctorReferral_fromDoctorId_createdAt_idx" ON "DoctorReferral"("fromDoctorId", "createdAt");
CREATE INDEX IF NOT EXISTS "DoctorReferral_linkedPatientUserId_idx" ON "DoctorReferral"("linkedPatientUserId");

CREATE TABLE IF NOT EXISTS "FamilyMember" (
  "id" TEXT NOT NULL,
  "ownerUserId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "relation" TEXT NOT NULL,
  "gender" TEXT,
  "dateOfBirth" TIMESTAMP(3),
  "bloodType" TEXT,
  "nationalId" TEXT,
  "phone" TEXT,
  "allergies" TEXT,
  "chronicConditions" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FamilyMember_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FamilyMember_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "FamilyMember_ownerUserId_idx" ON "FamilyMember"("ownerUserId");

CREATE TABLE IF NOT EXISTS "PatientLabReading" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "familyMemberId" TEXT,
  "markerKey" TEXT NOT NULL,
  "markerLabel" TEXT NOT NULL,
  "value" DOUBLE PRECISION NOT NULL,
  "unit" TEXT NOT NULL,
  "refMin" DOUBLE PRECISION,
  "refMax" DOUBLE PRECISION,
  "status" TEXT NOT NULL,
  "measuredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PatientLabReading_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PatientLabReading_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "PatientLabReading_userId_markerKey_measuredAt_idx" ON "PatientLabReading"("userId", "markerKey", "measuredAt");

CREATE TABLE IF NOT EXISTS "AppointmentWaitlist" (
  "id" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL,
  "patientUserId" TEXT NOT NULL,
  "patientName" TEXT NOT NULL,
  "patientPhone" TEXT NOT NULL,
  "patientNationalId" TEXT,
  "preferredDate" TEXT,
  "note" TEXT,
  "status" TEXT NOT NULL DEFAULT 'waiting',
  "notifiedSlotIso" TEXT,
  "notifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppointmentWaitlist_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AppointmentWaitlist_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AppointmentWaitlist_patientUserId_fkey" FOREIGN KEY ("patientUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AppointmentWaitlist_doctorId_status_createdAt_idx" ON "AppointmentWaitlist"("doctorId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "AppointmentWaitlist_patientUserId_status_idx" ON "AppointmentWaitlist"("patientUserId", "status");
