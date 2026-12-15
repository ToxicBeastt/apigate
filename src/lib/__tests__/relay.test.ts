import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  generateApiKeySecret,
  hashApiKey,
  verifyApiKeyHash,
} from "../crypto-keys.ts";
import { InMemorySlidingWindowRateLimiter } from "../rate-limiter.ts";
import {
  createApiKey,
  listApiKeys,
  revokeApiKey,
  verifyBearerApiKey,
} from "../store.ts";

describe("1. API Key Hashing & Lifecycle", () => {
  it("hashes secrets with SHA-256 and never stores plaintext", () => {
    const { plaintext, keyPrefix, secretHash } = generateApiKeySecret();
    assert.ok(plaintext.startsWith("rly_live_"));
    assert.notEqual(secretHash, plaintext);
    assert.equal(secretHash, hashApiKey(plaintext));
    assert.ok(keyPrefix.includes("..."));
    assert.equal(verifyApiKeyHash(plaintext, secretHash), true);
    assert.equal(verifyApiKeyHash(`${plaintext}x`, secretHash), false);
  });
});

describe("2. Sliding Window Rate Limiter", () => {
  it("enforces per-key limit and returns allowed=false when exceeded", () => {
    const limiter = new InMemorySlidingWindowRateLimiter();
    assert.equal(limiter.consume("key_test", 2).allowed, true);
    assert.equal(limiter.consume("key_test", 2).allowed, true);
    const third = limiter.consume("key_test", 2);
    assert.equal(third.allowed, false);
    assert.equal(third.remaining, 0);
    limiter.reset("key_test");
    assert.equal(limiter.consume("key_test", 2).allowed, true);
  });
});

describe("3. Store Verification: Valid, Invalid, Revoked & Expired Keys", () => {
  const dbFile = path.join(process.cwd(), "data", "relay-db.json");
  let backup: string | null = null;

  before(() => {
    if (fs.existsSync(dbFile)) backup = fs.readFileSync(dbFile, "utf8");
  });

  after(() => {
    if (backup !== null) {
      fs.writeFileSync(dbFile, backup, "utf8");
    } else if (fs.existsSync(dbFile)) {
      fs.unlinkSync(dbFile);
    }
  });

  it("validates active keys, rejects invalid/revoked/expired keys, and masks list output", () => {
    const { apiKey, plaintextSecret } = createApiKey({
      projectId: "prj_core",
      name: "Test Worker Key",
      scopes: ["demo:read"],
      rateLimitPerMin: 5,
    });

    // Masked list never exposes plaintext or hash
    const listed = listApiKeys().find((k) => k.id === apiKey.id);
    assert.ok(listed);
    assert.equal("secretHash" in listed, false);

    // Valid key passes
    const valid = verifyBearerApiKey(plaintextSecret);
    assert.equal(valid.ok, true);

    // Invalid key fails
    const invalid = verifyBearerApiKey("rly_live_invalid_secret_value");
    assert.equal(invalid.ok, false);
    if (!invalid.ok) assert.equal(invalid.reason, "INVALID");

    // Revoked key fails immediately
    revokeApiKey(apiKey.id);
    const revoked = verifyBearerApiKey(plaintextSecret);
    assert.equal(revoked.ok, false);
    if (!revoked.ok) assert.equal(revoked.reason, "REVOKED");

    // Expired key fails
    const expired = createApiKey({
      projectId: "prj_core",
      name: "Expired Key",
      scopes: ["demo:read"],
      rateLimitPerMin: 5,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const expCheck = verifyBearerApiKey(expired.plaintextSecret);
    assert.equal(expCheck.ok, false);
    if (!expCheck.ok) assert.equal(expCheck.reason, "EXPIRED");
  });
});
