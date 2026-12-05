import { registrationPausedResponse } from "@/lib/auth/registration-paused";

export const runtime = "nodejs";

/** New accounts are refused while the account database remains outside Russia. */
export async function POST() {
  return registrationPausedResponse();
}
