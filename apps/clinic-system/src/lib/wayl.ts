import crypto from "crypto";
import { BASIC_PLAN_FREE, basicFreeUntil, fullEndsAt, purchaseBlocked, stackFull } from "@/lib/planPhase";
import { revalidatePath, revalidateTag } from "next/cache";
import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { sendMessage, getAdminUserId } from "@/app/actions/messages";

const WAYL_API_BASE = "https://api.thewayl.com";
const DEFAULT_USD_TO_IQD_RATE = 1500;
const DEFAULT_BASIC_IQD = 15000; // $10 at 1,500 IQD/USD

export function isWaylConfigured(): boolean {
  if (process.env.WAYL_ENABLED?.trim().toLowerCase() === "false") return false;
  return Boolean(process.env.WAYL_API_KEY?.trim() && process.env.WAYL_WEBHOOK_SECRET?.trim());
}

export function getUsdToIqdRate(): number {
  const raw = Number(process.env.WAYL_USD_TO_IQD_RATE);
  return Number.isFinite(raw) && raw >= 500 ? Math.round(raw) : DEFAULT_USD_TO_IQD_RATE;
}

export function usdToIqd(usdAmount: number): number {
  // If a legacy IQD figure (>= 1,000) is ever passed, keep it as-is; otherwise convert USD -> IQD
  if (usdAmount >= 1000) return Math.round(usdAmount);
  return Math.max(1000, Math.round(usdAmount * getUsdToIqdRate()));
}

export function getBasicPriceIqd(): number {
  const raw = Number(process.env.WAYL_BASIC_PRICE_IQD);
  return Number.isFinite(raw) && raw >= 1000 ? Math.round(raw) : DEFAULT_BASIC_IQD;
}

export function getAppBaseUrl(): string {
  const url =
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://tabibee.com";
  return url.replace(/\/+$/, "");
}

function getWaylEnv(): "live" | "test" {
  return process.env.WAYL_ENV?.trim() === "test" ? "test" : "live";
}

/**
 * Timing-safe HMAC-SHA256 verification over the exact raw webhook body bytes.
 * Wayl sends a 64-character hex digest in `x-wayl-signature-256` (or `x-wayl-signature`).
 */
export function verifyWaylSignature(rawBody: Buffer, signatureHeader: string | null): boolean {
  const secret = process.env.WAYL_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const trimmed = signatureHeader.trim();
  if (!/^[0-9a-f]{64}$/i.test(trimmed)) return false;

  const provided = Buffer.from(trimmed, "hex");
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest();
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

export async function createWaylPaymentLink(params: {
  referenceId: string;
  amountIqd: number;
  label: string;
  redirectionUrl: string;
}): Promise<{ ok: true; url: string; code?: string } | { ok: false; error: string }> {
  const apiKey = process.env.WAYL_API_KEY?.trim();
  const webhookSecret = process.env.WAYL_WEBHOOK_SECRET?.trim();
  if (!apiKey || !webhookSecret) {
    return { ok: false, error: "not_configured" };
  }

  const webhookUrl = `${getAppBaseUrl()}/api/payments/wayl/webhook`;

  try {
    const res = await fetch(`${WAYL_API_BASE}/api/v1/links`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-WAYL-AUTHENTICATION": apiKey,
      },
      body: JSON.stringify({
        env: getWaylEnv(),
        referenceId: params.referenceId,
        total: params.amountIqd,
        currency: "IQD",
        customParameter: "",
        lineItem: [
          {
            label: params.label,
            amount: params.amountIqd,
            type: "increase",
          },
        ],
        webhookUrl,
        webhookSecret,
        redirectionUrl: params.redirectionUrl,
      }),
      cache: "no-store",
    });

    const json = (await res.json().catch(() => null)) as
      | { data?: { url?: string; code?: string }; message?: string }
      | null;

    if (!res.ok || !json?.data?.url) {
      console.error("[Wayl createLink failed]", res.status, json?.message);
      return { ok: false, error: "gateway_error" };
    }

    return { ok: true, url: json.data.url, code: json.data.code };
  } catch (err) {
    console.error("[Wayl createLink exception]", err);
    return { ok: false, error: "network_error" };
  }
}

export async function fetchWaylPaymentLink(referenceId: string): Promise<{
  ok: boolean;
  status?: string;
  total?: number;
  paymentMethod?: string | null;
  code?: string | null;
}> {
  const apiKey = process.env.WAYL_API_KEY?.trim();
  if (!apiKey) return { ok: false };

  try {
    const res = await fetch(
      `${WAYL_API_BASE}/api/v1/links/${encodeURIComponent(referenceId)}`,
      {
        method: "GET",
        headers: {
          "X-WAYL-AUTHENTICATION": apiKey,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return { ok: false };
    const json = (await res.json().catch(() => null)) as {
      data?: {
        status?: string;
        total?: number;
        paymentMethod?: string | null;
        code?: string | null;
      };
    } | null;
    if (!json?.data) return { ok: false };
    return {
      ok: true,
      status: json.data.status,
      total: typeof json.data.total === "number" ? json.data.total : undefined,
      paymentMethod: json.data.paymentMethod ?? null,
      code: json.data.code ?? null,
    };
  } catch (err) {
    console.error("[Wayl fetchLink exception]", err);
    return { ok: false };
  }
}

export function isWaylLinkPaid(status: string | undefined): boolean {
  return status === "Complete" || status === "Delivered";
}

/**
 * Idempotently marks a pending SubscriptionOrder as paid and activates/extends
 * the doctor's subscription. Safe against duplicate webhooks and concurrent redirects.
 */
export async function fulfillSubscriptionOrder(
  referenceId: string,
  paymentMethod?: string | null
): Promise<{ fulfilled: boolean; plan?: string }> {
  if (!isSystemRls()) return withSystemRls(() => fulfillSubscriptionOrder(referenceId, paymentMethod));
  const order = await prisma.subscriptionOrder.findUnique({ where: { id: referenceId } });
  if (!order) return { fulfilled: false };
  if (order.status === "paid") return { fulfilled: true, plan: order.plan };

  const claimed = await prisma.subscriptionOrder.updateMany({
    where: { id: referenceId, status: "pending" },
    data: {
      status: "paid",
      paidAt: new Date(),
      paymentMethod: paymentMethod ?? order.paymentMethod ?? null,
    },
  });

  if (claimed.count === 0) {
    const fresh = await prisma.subscriptionOrder.findUnique({ where: { id: referenceId } });
    return { fulfilled: fresh?.status === "paid", plan: fresh?.plan };
  }

  const now = new Date();
  const existing = await prisma.doctorSubscription.findUnique({
    where: { doctorId: order.doctorId },
  });

  const live = !!existing && existing.expiresAt > now;
  let plan: string = order.plan === "basic" ? "basic" : "full";
  let expiresAt: Date;

  if (plan === "full" && live && !purchaseBlocked(existing, "full", now)) {
    // Full plan bought after the free full days ended: basic days keep running in parallel.
    ({ plan, expiresAt } = stackFull(existing, order.months, now));
  } else if (plan === "full" && live) {
    // Paid while a full plan was still running (checkout normally blocks this): extend it.
    const fullEnd = new Date(fullEndsAt(existing!.plan, existing!.expiresAt) ?? existing!.expiresAt.getTime());
    fullEnd.setMonth(fullEnd.getMonth() + order.months);
    expiresAt = fullEnd > existing!.expiresAt ? fullEnd : existing!.expiresAt;
    plan = existing!.expiresAt > fullEnd ? `fx:${fullEnd.getTime()}` : "full";
  } else {
    const baseDate = live && existing!.plan === plan ? new Date(existing!.expiresAt) : new Date(now);
    expiresAt = new Date(baseDate);
    expiresAt.setMonth(expiresAt.getMonth() + order.months);
  }
  if (BASIC_PLAN_FREE) {
    if (plan === "basic") {
      expiresAt = basicFreeUntil();
    } else {
      const fullEnd = plan.startsWith("fx:") ? Number(plan.slice(3)) : expiresAt.getTime();
      plan = `fx:${fullEnd}`;
      expiresAt = basicFreeUntil();
    }
  }
  await prisma.doctorSubscription.upsert({
    where: { doctorId: order.doctorId },
    update: { plan, expiresAt, notified: false },
    create: { doctorId: order.doctorId, plan, expiresAt, notified: false },
  });

  revalidateTag("subscriptions", "default");
  revalidatePath("/[locale]/doctor", "layout");
  revalidatePath("/[locale]/doctor/settings", "page");
  revalidatePath("/[locale]/doctor/posts", "page");
  revalidatePath("/[locale]/subscribe", "page");
  revalidatePath("/[locale]/admin", "layout");

  try {
    const [doctor, adminId] = await Promise.all([
      prisma.doctor.findUnique({
        where: { id: order.doctorId },
        select: { nameAr: true, userId: true },
      }),
      getAdminUserId(),
    ]);
    const planLabel = plan === "basic" ? "الخطة الأساسية ($10)" : "الخطة الكاملة";
    const durLabel = order.months === 12 ? "سنة كاملة" : "شهر واحد";

    if (doctor?.userId) {
      await sendMessage(
        "system",
        doctor.userId,
        `تم استلام الدفع الإلكتروني وتفعيل ${planLabel} (${durLabel}) تلقائياً حتى ${expiresAt.toLocaleDateString("ar-IQ")}.`
      );
    }
    if (adminId && doctor) {
      const approxUsd = Math.round(order.amountIqd / getUsdToIqdRate());
      await sendMessage(
        "system",
        adminId,
        `دفع إلكتروني ناجح (Wayl): د. ${doctor.nameAr} — ${planLabel} (${durLabel}) بقيمة $${approxUsd}.`
      );
    }
  } catch (err) {
    console.error("[fulfillSubscriptionOrder notify]", err);
  }

  return { fulfilled: true, plan };
}
