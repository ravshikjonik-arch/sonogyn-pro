import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { signUnsubscribeToken, verifyUnsubscribeToken } from "../unsubscribe-token";

const previous = process.env.UNSUBSCRIBE_TOKEN_SECRET;

describe("unsubscribe token", () => {
  afterEach(() => {
    if (previous === undefined) delete process.env.UNSUBSCRIBE_TOKEN_SECRET;
    else process.env.UNSUBSCRIBE_TOKEN_SECRET = previous;
  });

  it("round-trips a normalized address", () => {
    process.env.UNSUBSCRIBE_TOKEN_SECRET = "test-unsubscribe-secret";
    const token = signUnsubscribeToken("  Doctor@Example.com ");
    assert.ok(token);
    assert.equal(verifyUnsubscribeToken(token), "doctor@example.com");
  });

  it("rejects a changed signature", () => {
    process.env.UNSUBSCRIBE_TOKEN_SECRET = "test-unsubscribe-secret";
    const token = signUnsubscribeToken("doctor@example.com");
    assert.ok(token);
    const broken = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;
    assert.equal(verifyUnsubscribeToken(broken), null);
  });

  it("rejects a token signed with another secret", () => {
    process.env.UNSUBSCRIBE_TOKEN_SECRET = "test-unsubscribe-secret";
    const token = signUnsubscribeToken("doctor@example.com");
    assert.ok(token);
    process.env.UNSUBSCRIBE_TOKEN_SECRET = "other-unsubscribe-secret";
    assert.equal(verifyUnsubscribeToken(token), null);
  });
});
