import { paymentPausedResponse } from "@/lib/payment/payment-paused";

export const runtime = "nodejs";

/** Stripe Checkout does not run while PRO payment is paused. */
export async function POST() {
  return paymentPausedResponse();
}
