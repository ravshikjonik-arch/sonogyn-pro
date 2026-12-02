import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { scrubSentryEvent } from "../scrub-event";

describe("scrubSentryEvent", () => {
  it("redacts PHI keys in extra context", () => {
    const out = scrubSentryEvent(
      {
        type: "error",
        extra: { patient: "Jane Doe", module: "orads" },
      } as unknown as Parameters<typeof scrubSentryEvent>[0],
      {},
    );
    assert.equal((out?.extra as Record<string, unknown>).patient, "[redacted]");
    assert.equal((out?.extra as Record<string, unknown>).module, "orads");
  });

  it("strips request body and cookies", () => {
    const out = scrubSentryEvent(
      {
        type: "error",
        request: {
          url: "/api/cases/abc?email=test@x.ru",
          data: { conclusion: "secret" },
          cookies: { sb: "token" },
          headers: { authorization: "Bearer x" },
        },
      } as unknown as Parameters<typeof scrubSentryEvent>[0],
      {},
    );
    assert.equal(out?.request?.data, undefined);
    assert.equal(out?.request?.cookies, undefined);
    assert.equal(out?.request?.headers?.authorization, "[redacted]");
  });

  it("redacts phone, name, and free-text clinical fields", () => {
    const out = scrubSentryEvent(
      {
        type: "error",
        message: "save failed for Иванова Мария +7 900 123-45-67",
        extra: { findings: "миома матки", module: "orads" },
        exception: { values: [{ type: "Error", value: "patient +79001234567" }] },
      } as unknown as Parameters<typeof scrubSentryEvent>[0],
      {},
    );
    assert.equal((out?.extra as Record<string, unknown>).findings, "[redacted]");
    assert.equal((out?.extra as Record<string, unknown>).module, "orads");
    assert.doesNotMatch(out?.message ?? "", /Иванова|900|7900/);
    assert.doesNotMatch(out?.exception?.values?.[0]?.value ?? "", /7900/);
  });

  it("truncates long string values", () => {
    const out = scrubSentryEvent(
      {
        type: "error",
        extra: { module: "hello ".repeat(200) },
      } as unknown as Parameters<typeof scrubSentryEvent>[0],
      {},
    );
    const note = (out?.extra as Record<string, unknown>).module as string;
    assert.match(note, /truncated/);
  });
});
