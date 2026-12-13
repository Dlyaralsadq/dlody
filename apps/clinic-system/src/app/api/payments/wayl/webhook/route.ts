import { NextRequest, NextResponse } from "next/server";
import { withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import {
  verifyWaylSignature,
  fetchWaylPaymentLink,
  isWaylLinkPaid,
  fulfillSubscriptionOrder,
} from "@/lib/wayl";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const rawBuffer = Buffer.from(await req.arrayBuffer());
  const signature =
    req.headers.get("x-wayl-signature-256") ?? req.headers.get("x-wayl-signature");

  if (!verifyWaylSignature(rawBuffer, signature)) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let payload: {
    referenceId?: string;
    paymentStatus?: string;
    paymentMethod?: string | null;
    total?: number;
  };
  try {
    payload = JSON.parse(rawBuffer.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const referenceId = payload.referenceId?.trim();
  if (!referenceId) {
    return NextResponse.json({ ok: true });
  }

  return withSystemRls(async () => {
  const order = await prisma.subscriptionOrder.findUnique({ where: { id: referenceId } });
  if (!order) {
    return NextResponse.json({ ok: true });
  }
  if (order.status === "paid") {
    return NextResponse.json({ ok: true });
  }

  // Confirm status and total directly with Wayl REST API for defense-in-depth
  const link = await fetchWaylPaymentLink(referenceId);
  const paidByWebhook = payload.paymentStatus === "Paid";
  const paidByApi = link.ok && isWaylLinkPaid(link.status);

  if (paidByApi || (paidByWebhook && !link.ok)) {
    const reportedTotal = link.total ?? payload.total ?? 0;
    if (reportedTotal >= order.amountIqd) {
      await fulfillSubscriptionOrder(
        referenceId,
        link.paymentMethod ?? payload.paymentMethod ?? null
      );
    }
  } else if (
    link.status === "Cancelled" ||
    link.status === "Rejected" ||
    link.status === "Returned"
  ) {
    await prisma.subscriptionOrder.updateMany({
      where: { id: referenceId, status: "pending" },
      data: { status: "failed" },
    });
  }

  return NextResponse.json({ ok: true });
  });
}
