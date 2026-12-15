import crypto from "crypto";

const KEY_PREFIX_LABEL = "rly_live_";

export function generateApiKeySecret(): {
  plaintext: string;
  keyPrefix: string;
  secretHash: string;
} {
  const randomPart = crypto.randomBytes(24).toString("hex");
  const plaintext = `${KEY_PREFIX_LABEL}${randomPart}`;
  const keyPrefix = `${plaintext.slice(0, 15)}...${plaintext.slice(-4)}`;
  const secretHash = hashApiKey(plaintext);
  return { plaintext, keyPrefix, secretHash };
}

export function hashApiKey(secret: string): string {
  return crypto.createHash("sha256").update(secret).digest("hex");
}

export function verifyApiKeyHash(secret: string, storedHash: string): boolean {
  const candidate = Buffer.from(hashApiKey(secret), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}
