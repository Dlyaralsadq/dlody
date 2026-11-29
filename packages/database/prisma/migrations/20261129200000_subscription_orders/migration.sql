CREATE TABLE IF NOT EXISTS "SubscriptionOrder" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "months" INTEGER NOT NULL,
    "amountIqd" INTEGER NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'wayl',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "providerCode" TEXT,
    "checkoutUrl" TEXT,
    "paymentMethod" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SubscriptionOrder_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SubscriptionOrder_doctorId_createdAt_idx" ON "SubscriptionOrder"("doctorId", "createdAt");
CREATE INDEX IF NOT EXISTS "SubscriptionOrder_status_idx" ON "SubscriptionOrder"("status");
