import { NextResponse } from "next/server";

export const REGISTRATION_PAUSED_MESSAGE =
  "Регистрация приостановлена: база аккаунтов ещё находится за пределами России (Supabase, регион eu-west-1). Подробности — в политике конфиденциальности.";

export function registrationPausedResponse(): NextResponse {
  return NextResponse.json(
    { ok: false, error: REGISTRATION_PAUSED_MESSAGE, code: "registration_paused" },
    { status: 403 },
  );
}
