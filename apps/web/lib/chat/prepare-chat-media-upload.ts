import sharp from "sharp";

import { maskBurnedInOverlayBands } from "@/lib/ai/imaging-cds/mask-burned-in-overlay";
import { stripImageMetadata } from "@/lib/security/strip-image-metadata";
import { chatMediaTypeFromFile } from "@/lib/supabase/chat-media-storage";

export type PreparedChatMediaUpload =
  | {
      ok: true;
      buffer: Buffer;
      contentType: string;
      mediaType: "image" | "video";
      metadataStripped: boolean;
    }
  | { ok: false; error: string };

const CHAT_IMAGE_MAX_EDGE = 1600;

/** Blur the header and footer, then shrink. A client can skip its own blur; this still runs. */
async function maskAndCompressChatImage(
  buffer: Buffer,
  contentType: string,
): Promise<{ buffer: Buffer; contentType: string }> {
  const masked = await maskBurnedInOverlayBands(buffer, contentType);
  const meta = await sharp(masked, { failOn: "none" }).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width <= CHAT_IMAGE_MAX_EDGE && height <= CHAT_IMAGE_MAX_EDGE) {
    return { buffer: masked, contentType };
  }
  const out = await sharp(masked, { failOn: "none" })
    .resize({
      width: CHAT_IMAGE_MAX_EDGE,
      height: CHAT_IMAGE_MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return { buffer: out, contentType: "image/jpeg" };
}

/**
 * Server-side chat media: raster images lose EXIF/IPTC/XMP, the top and bottom
 * bands are blurred, and a long edge is capped. Video is unchanged.
 */
export async function prepareChatMediaUpload(file: File): Promise<PreparedChatMediaUpload> {
  const mediaType = chatMediaTypeFromFile(file);
  if (!mediaType) {
    return { ok: false, error: "Нужен файл изображения или видео" };
  }

  if (mediaType === "video") {
    return {
      ok: true,
      buffer: Buffer.from(await file.arrayBuffer()),
      contentType: file.type || "application/octet-stream",
      mediaType: "video",
      metadataStripped: false,
    };
  }

  const raw = Buffer.from(await file.arrayBuffer());
  const uploadContentType = file.type || "image/jpeg";
  const stripped = await stripImageMetadata(raw, uploadContentType);
  if (!stripped.ok) {
    return { ok: false, error: stripped.error };
  }
  const compressed = await maskAndCompressChatImage(stripped.buffer, stripped.contentType);

  return {
    ok: true,
    buffer: compressed.buffer,
    contentType: compressed.contentType,
    mediaType: "image",
    metadataStripped: stripped.stripped,
  };
}
