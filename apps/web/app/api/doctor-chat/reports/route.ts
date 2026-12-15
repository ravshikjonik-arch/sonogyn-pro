import { NextResponse } from "next/server";
import { z } from "zod";

import { isSharedChatEmail } from "@/lib/chat/doctor-chat-identity";
import { openDoctorChatDb } from "@/lib/chat/open-doctor-chat-db";
import { rejectIfRateLimitedForUser, rejectIfRateLimitedPreset } from "@/lib/security/api-rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { safeLog } from "@/lib/security/safeLog";

const ReportSchema = z.object({
  channelId: z.string().uuid(),
  messageId: z.string().uuid(),
  reason: z.enum(["spam", "personal_data", "insult"]),
});

/** Logged-in report. Stores the reason and the message id, not the message text. */
export async function POST(request: Request) {
  const limited = await rejectIfRateLimitedPreset(request, "doctor-chat-report", RL.syncBurst);
  if (limited) return limited;

  const opened = await openDoctorChatDb(request);
  if (!opened.ok) return opened.response;
  const { db, authorId, guest, email } = opened;

  if (guest) {
    return NextResponse.json(
      { error: "Жалобу может отправить только вошедший врач." },
      { status: 401 },
    );
  }
  if (isSharedChatEmail(email)) {
    return NextResponse.json(
      { error: "С общего демо-входа жалобу отправить нельзя." },
      { status: 403 },
    );
  }

  const userRl = await rejectIfRateLimitedForUser(authorId, "doctor-chat-report", RL.syncBurst);
  if (userRl) return userRl;

  const json = await request.json().catch(() => null);
  const parsed = ReportSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Укажите сообщение и причину." }, { status: 400 });
  }

  const { data: row, error: lookupError } = await db
    .from("doctor_chat_messages")
    .select("id")
    .eq("id", parsed.data.messageId)
    .eq("channel_id", parsed.data.channelId)
    .maybeSingle();

  if (lookupError) {
    safeLog("doctor chat report lookup", { message: lookupError.message });
    return NextResponse.json({ error: "Не удалось проверить сообщение." }, { status: 500 });
  }
  if (!row) {
    return NextResponse.json({ error: "Сообщение не найдено." }, { status: 404 });
  }

  const { error } = await db.rpc("insert_security_audit_event", {
    p_category: "moderation",
    p_action: "chat_report",
    p_resource: "doctor_chat_message",
    p_resource_id: parsed.data.messageId,
    p_success: true,
    p_metadata: { reason: parsed.data.reason, channel_id: parsed.data.channelId },
    p_request_id: null,
  });

  if (error) {
    safeLog("doctor chat report", { message: error.message });
    return NextResponse.json({ error: "Жалоба не записалась. Попробуйте позже." }, { status: 503 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
