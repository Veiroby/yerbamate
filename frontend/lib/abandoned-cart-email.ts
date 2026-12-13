import "server-only";

import type {
  AbandonedCartRecovery,
  AbandonedCartReminderLog,
  AbandonedCartSettings,
  AbandonedReminderStage,
  ReminderSendSource,
} from "@/app/generated/prisma/client";
import { prisma } from "@/lib/db";
import { sendAbandonedCartTemplateEmail } from "@/lib/email";
import { signCartReminderUnsubscribe, unsubscribeSecret } from "@/lib/email-unsubscribe";
import { emailLocaleOf } from "@/lib/email-order-blocks";
import {
  calculateNextReminderAt,
  computeReminderStage,
  getAbandonedCartSettings,
} from "@/lib/abandoned-cart";

type RecoveryForSend = AbandonedCartRecovery & {
  user: { id: string; email: string; name: string | null } | null;
  cart: {
    id: string;
    locale: string;
    items: {
      quantity: number;
      unitPrice: { toString(): string };
      total?: { toString(): string };
      product: {
        name: string;
        slug?: string | null;
        currency: string;
        images?: { url: string }[];
      } | null;
      variant?: { sku: string; attributes?: unknown } | null;
    }[];
  };
};

const SUBJECT_BY_STAGE: Record<AbandonedReminderStage, string> = {
  FIRST: "You left something in your cart",
  SECOND: "Your cart is still waiting",
  THIRD: "Final reminder: your cart items are almost gone",
};

function getRecoveryUrl(token: string) {
  const origin = process.env.NEXT_PUBLIC_APP_ORIGIN ?? "http://localhost:3000";
  return `${origin}/api/cart/recover/${token}`;
}

function getSubjectForStage(stage: AbandonedReminderStage, settings: AbandonedCartSettings) {
  if (stage === "FIRST" && settings.firstSubject?.trim()) return settings.firstSubject.trim();
  if (stage === "SECOND" && settings.secondSubject?.trim()) return settings.secondSubject.trim();
  if (stage === "THIRD" && settings.thirdSubject?.trim()) return settings.thirdSubject.trim();
  return SUBJECT_BY_STAGE[stage];
}

function cartTotal(items: RecoveryForSend["cart"]["items"]) {
  return items.reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0);
}

export async function sendAbandonedCartReminder(options: {
  recovery: RecoveryForSend;
  source: ReminderSendSource;
  sentByAdminId?: string;
  force?: boolean;
  settings?: AbandonedCartSettings;
}) {
  const settings = options.settings ?? (await getAbandonedCartSettings());
  const recovery = options.recovery;
  const email = recovery.email ?? recovery.user?.email ?? null;
  if (!email) {
    return { ok: false, error: "No customer email on cart" };
  }
  const optedOut = await prisma.emailPreference.findUnique({
    where: { email: email.toLowerCase() },
    select: { cartRemindersOptOut: true },
  });
  if (optedOut?.cartRemindersOptOut) {
    return { ok: false, error: "Customer unsubscribed from cart reminders" };
  }
  if (!unsubscribeSecret()) {
    return { ok: false, error: "Unsubscribe signing secret is not configured" };
  }
  if (!recovery.recoveryToken) {
    return { ok: false, error: "Recovery token is missing" };
  }

  const stage = computeReminderStage(recovery);
  if (!stage) return { ok: false, error: "All reminder stages already sent" };
  if (stage === "THIRD" && settings.thirdDelayHours <= 0) {
    return { ok: false, error: "Third reminder is disabled" };
  }

  const now = new Date();
  if (!options.force && recovery.lastReminderSentAt) {
    const cooldownMs = settings.cooldownHours * 60 * 60 * 1000;
    if (now.getTime() - recovery.lastReminderSentAt.getTime() < cooldownMs) {
      return { ok: false, error: "Reminder cooldown active" };
    }
  }

  const currency = recovery.cart.items[0]?.product?.currency ?? "EUR";
  const total = cartTotal(recovery.cart.items);
  const siteOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN ?? "http://localhost:3000";
  const recoveryUrl = getRecoveryUrl(recovery.recoveryToken);
  const formattedCartTotal = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(total);
  const locale = emailLocaleOf(recovery.cart.locale);
  const unsubscribeUrl = `${siteOrigin.replace(/\/$/, "")}/api/email/unsubscribe?token=${encodeURIComponent(signCartReminderUnsubscribe(email))}`;

  const subject = getSubjectForStage(stage, settings);
  const result = await sendAbandonedCartTemplateEmail({
    to: email,
    items: recovery.cart.items.map((item) => ({
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: { toString: () => (Number(item.unitPrice) * item.quantity).toFixed(2) },
      product: item.product,
      variant: item.variant,
    })),
    cartTotal: formattedCartTotal,
    currency,
    cartUrl: recoveryUrl,
    siteOrigin,
    customerName: recovery.customerName ?? recovery.user?.name,
    locale,
    unsubscribeUrl,
  });

  const logData: Omit<AbandonedCartReminderLog, "id"> = {
    recoveryId: recovery.id,
    stage,
    source: options.source,
    sentByAdminId: options.sentByAdminId ?? null,
    sentAt: now,
    email,
    subject,
    success: result.ok,
    error: result.ok ? null : result.error ?? "send failed",
  };
  await prisma.abandonedCartReminderLog.create({ data: logData });

  if (!result.ok) return result;

  await prisma.abandonedCartRecovery.update({
    where: { id: recovery.id },
    data: {
      status: "ABANDONED",
      abandonedAt: recovery.abandonedAt ?? now,
      reminderCount: { increment: 1 },
      lastReminderStage: stage,
      lastReminderSentAt: now,
      nextReminderAt:
        calculateNextReminderAt(stage, now, settings) ?? new Date("9999-01-01T00:00:00.000Z"),
    },
  });
  await prisma.cart.updateMany({
    where: { id: recovery.cartId },
    data: { abandonedCartEmailSentAt: now },
  });

  return { ok: true };
}
