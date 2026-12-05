import { registrationPausedResponse } from "@/lib/auth/registration-paused";

export const runtime = "nodejs";

/** Pilot registration intent no longer stores a new doctor profile. */
export async function POST() {
  return registrationPausedResponse();
}
