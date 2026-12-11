import { createCourseAdminClient } from "@/lib/courses/admin-client";

import { normalizeOptOutEmail } from "@/lib/mail/unsubscribe-token";

const TABLE = "email_opt_outs";

function isMissingTable(code: string | undefined): boolean {
  return code === "42P01" || code === "PGRST205";
}

/** Письма о курсе и шаге профиля, SMS и Telegram по этому адресу не слать. */
export async function isServiceMessageBlocked(email: string): Promise<boolean> {
  const normalized = normalizeOptOutEmail(email);
  if (!normalized) return false;
  const admin = createCourseAdminClient();
  if (!admin) return false;
  const { data, error } = await admin
    .from(TABLE)
    .select("email_normalized")
    .eq("email_normalized", normalized)
    .maybeSingle();
  if (error) {
    console.info("[mail/opt-out] lookup_failed", { code: error.code });
    return false;
  }
  return Boolean(data);
}

export async function recordEmailOptOut(email: string): Promise<"ok" | "unavailable" | "failed"> {
  const normalized = normalizeOptOutEmail(email);
  if (!normalized) return "failed";
  const admin = createCourseAdminClient();
  if (!admin) return "unavailable";
  const { error } = await admin.from(TABLE).upsert(
    { email_normalized: normalized },
    { onConflict: "email_normalized", ignoreDuplicates: true },
  );
  if (!error) return "ok";
  console.info("[mail/opt-out] write_failed", { code: error.code });
  return isMissingTable(error.code) ? "unavailable" : "failed";
}
