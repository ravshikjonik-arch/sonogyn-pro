import { TelegramService } from "@/services/telegram";
import { paymentPausedResponse } from "@/lib/payment/payment-paused";
import { loadPaymentViaSdk } from "@/lib/payment/yookassa-sdk-client";
import { isYooKassaConfigured } from "@/lib/payment/config";
import { fulfillSucceededPayment } from "@/lib/payment/fulfill-payment";
import { PAYMENT_MESSAGES, paymentError, paymentJson } from "@/lib/payment/responses";
import { guardYooKassaWebhook } from "@/lib/payment/webhook-middleware";
import { logError } from "@/services/logger";
import { createServiceRoleClient } from "@/utils/supabase/admin";

/** Checkout is paused. Existing webhook fulfillment of an already created payment stays. */
export async function handlePaymentCreate(_req: Request) {
  return paymentPausedResponse();
}

export async function handlePaymentWebhook(req: Request, rawBody: string) {
  if (!rawBody.trim()) {
    return paymentError("Пустое тело webhook.", 400);
  }

  if (!isYooKassaConfigured()) {
    return paymentError(PAYMENT_MESSAGES.webhookForbidden, 403);
  }

  const guard = guardYooKassaWebhook(req, rawBody);
  if (!guard.ok) {
    return paymentError(guard.message, guard.status);
  }

  const { event } = guard;
  const yookassaId = event.object.id;

  try {
    const remote = await loadPaymentViaSdk(yookassaId);
    const admin = createServiceRoleClient();

    const { data: row, error: findErr } = await admin
      .from("payments")
      .select("id, user_id, status, amount, description, metadata")
      .eq("yookassa_id", yookassaId)
      .maybeSingle();

    if (findErr) {
      logError("payment/webhook: ошибка поиска платежа", findErr.message, {
        channel: "payment",
        critical: true,
        context: { yookassaId, stage: "lookup" },
      });
      return paymentError("Ошибка базы данных.", 500);
    }

    if (!row) {
      return paymentJson({ ok: true, message: "Платёж не найден в системе — пропуск." });
    }

    const metadataUserId = remote.metadata?.userId;
    if (metadataUserId && metadataUserId !== row.user_id) {
      console.error("[payment/webhook] userId mismatch", { metadataUserId, rowUserId: row.user_id });
      return paymentError("Несовпадение metadata платежа.", 403);
    }

    const remoteAmount = Number.parseFloat(remote.amount?.value ?? "0");
    const rowAmount = Number(row.amount);
    if (Number.isFinite(remoteAmount) && Math.abs(remoteAmount - rowAmount) > 0.01) {
      console.error("[payment/webhook] amount mismatch", { remoteAmount, rowAmount });
      return paymentError("Сумма платежа не совпадает с заказом.", 403);
    }

    await admin
      .from("payments")
      .update({
        status: remote.status,
        metadata: remote.metadata ?? {},
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);

    if (event.event === "payment.succeeded" && remote.status === "succeeded") {
      const rowMeta = (row.metadata ?? remote.metadata ?? {}) as Record<string, string>;
      const { data: authUser } = await admin.auth.admin.getUserById(row.user_id as string);

      await fulfillSucceededPayment(admin, {
        paymentRowId: row.id as string,
        userId: row.user_id as string,
        yookassaId,
        amountRub: rowAmount,
        description: row.description as string | null,
        previousStatus: row.status as string,
        metadata: rowMeta,
        userEmail: authUser.user?.email ?? null,
      });
    } else if (
      event.event === "payment.canceled" ||
      remote.status === "canceled"
    ) {
      TelegramService.notifyAdminsSafe("payment.error", {
        stage: "webhook",
        yookassaId,
        userId: row.user_id,
        status: remote.status,
        event: event.event,
      });
    }

    return paymentJson({ ok: true, message: "Уведомление обработано." });
  } catch (err) {
    logError("payment/webhook: исключение при обработке webhook", err, {
      channel: "payment",
      critical: true,
      context: { yookassaId, stage: "webhook" },
    });
    return paymentError(PAYMENT_MESSAGES.webhookFailed, 500);
  }
}
