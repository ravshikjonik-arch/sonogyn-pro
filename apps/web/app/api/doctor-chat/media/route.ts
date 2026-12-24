import { NextResponse } from "next/server";
import { z } from "zod";

import { rejectIfRateLimitedForUser, rejectIfRateLimitedPreset } from "@/lib/security/api-rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { safeLog } from "@/lib/security/safeLog";
import { isSharedChatEmail } from "@/lib/chat/doctor-chat-identity";
import { openDoctorChatDb } from "@/lib/chat/open-doctor-chat-db";
import { chatMediaObjectPath, DOCTOR_CHAT_MEDIA_BUCKET } from "@/lib/supabase/chat-media-storage";
import { prepareChatMediaUpload } from "@/lib/chat/prepare-chat-media-upload";
import { DEIDENTIFIED_IMAGE_REQUIRED_MESSAGE, isDeidentifiedFlag } from "@/lib/security/deidentified-image";
import { validateChatMediaUpload } from "@/lib/security/file-validation";
import { chatMediaTypeFromFile } from "@/lib/supabase/chat-media-storage";

const BodySchema = z.object({
  scope: z.enum(["channel", "case-comment"]),
  scopeId: z.string().uuid(),
});

export async function POST(request: Request) {
  const limited = await rejectIfRateLimitedPreset(request, "doctor-chat-media-upload", RL.syncBurst);
  if (limited) return limited;

  const opened = await openDoctorChatDb(request);
  if (!opened.ok) return opened.response;
  const { db, authorId, guest, email } = opened;

  if (guest || isSharedChatEmail(email)) {
    return NextResponse.json(
      {
        error:
          "Сайтом можно пользоваться без регистрации. Чтобы отправить файл, войдите в уже существующий аккаунт. Читать чат можно без входа.",
      },
      { status: 401 },
    );
  }

  const userRl = await rejectIfRateLimitedForUser(authorId, "doctor-chat-media-upload", RL.syncBurst);
  if (userRl) return userRl;

  const form = await request.formData().catch(() => null);
  const parsed = BodySchema.safeParse({
    scope: form?.get("scope"),
    scopeId: form?.get("scopeId"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Файл не найден" }, { status: 400 });
  }

  if (chatMediaTypeFromFile(file) === "image" && !isDeidentifiedFlag(form?.get("deidentified"))) {
    return NextResponse.json({ error: DEIDENTIFIED_IMAGE_REQUIRED_MESSAGE }, { status: 400 });
  }

  const validation = await validateChatMediaUpload(file);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const prepared = await prepareChatMediaUpload(file);
  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const storagePath = chatMediaObjectPath(authorId, parsed.data.scope, parsed.data.scopeId, file.name);
  const { error } = await db.storage
    .from(DOCTOR_CHAT_MEDIA_BUCKET)
    .upload(storagePath, prepared.buffer, {
      contentType: prepared.contentType,
      upsert: false,
    });

  if (error) {
    safeLog("doctor chat media upload error", { code: error.name, message: error.message });
    return NextResponse.json({ error: "Не удалось загрузить файл" }, { status: 500 });
  }

  return NextResponse.json(
    {
      storagePath,
      mediaType: prepared.mediaType,
      metadataStripped: prepared.metadataStripped,
    },
    { status: 201 },
  );
}
