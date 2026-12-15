import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";

import { prepareChatMediaUpload } from "../prepare-chat-media-upload";

async function jpegFileWithExif(): Promise<File> {
  const buffer = await sharp({
    create: { width: 2, height: 2, channels: 3, background: { r: 10, g: 20, b: 30 } },
  })
    .jpeg()
    .withMetadata({ exif: { IFD0: { Copyright: "PHI-should-not-leak" } } })
    .toBuffer();
  const blob = new Blob([new Uint8Array(buffer)], { type: "image/jpeg" });
  return new File([blob], "us.jpg", { type: "image/jpeg" });
}

async function jpegWithSplitHeader(): Promise<File> {
  const width = 200;
  const height = 200;
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 3;
      if (y < 30) {
        const white = x < 100;
        raw[i] = white ? 255 : 0;
        raw[i + 1] = white ? 255 : 0;
        raw[i + 2] = white ? 255 : 0;
      } else {
        raw[i] = 0;
        raw[i + 1] = 0;
        raw[i + 2] = 255;
      }
    }
  }
  const jpeg = await sharp(raw, { raw: { width, height, channels: 3 } }).jpeg().toBuffer();
  return new File([new Uint8Array(jpeg)], "header.jpg", { type: "image/jpeg" });
}

describe("prepareChatMediaUpload", () => {
  it("strips metadata from raster images", async () => {
    const result = await prepareChatMediaUpload(await jpegFileWithExif());
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.mediaType, "image");
    assert.equal(result.metadataStripped, true);
    assert.equal(result.buffer.includes(Buffer.from("PHI-should-not-leak")), false);
  });

  it("blurs a high-contrast name band at the top", async () => {
    const result = await prepareChatMediaUpload(await jpegWithSplitHeader());
    assert.equal(result.ok, true);
    if (!result.ok) return;
    const { data } = await sharp(result.buffer).raw().toBuffer({ resolveWithObject: true });
    const width = 200;
    const x = 100;
    const y = 10;
    const i = (y * width + x) * 3;
    const red = data[i] ?? 0;
    assert.ok(red > 20 && red < 235, `expected a blurred header pixel, got ${red}`);
  });
});
