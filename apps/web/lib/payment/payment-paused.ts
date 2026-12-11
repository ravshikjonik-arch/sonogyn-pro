import { NextResponse } from "next/server";

export const PAYMENT_PAUSED_MESSAGE =
  "Оплата PRO приостановлена, пока база аккаунтов не будет в России и чек можно будет выдать в «Мой налог».";

/** Пока истина, витрина не показывает цену и кнопку оплаты. */
export const PAYMENTS_PUBLICLY_PAUSED = true;

export function paymentPausedResponse(): NextResponse {
  return NextResponse.json(
    { ok: false, error: PAYMENT_PAUSED_MESSAGE, code: "payment_paused" },
    { status: 403 },
  );
}
