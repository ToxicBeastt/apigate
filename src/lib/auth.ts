import crypto from "crypto";
import { cookies } from "next/headers";
import type { RelayRole, RelayUser } from "./types";

const SESSION_COOKIE = "relay_session";
const SESSION_SECRET =
  process.env.RELAY_SESSION_SECRET || "relay-demo-secret-change-in-prod";

export const DEMO_USERS: (RelayUser & { password: string })[] = [
  {
    id: "rly_admin",
    name: "Daffa Pratama",
    email: "admin@relay.demo",
    role: "ADMIN",
    password: "Password123!",
  },
  {
    id: "rly_dev",
    name: "Nayla Putri",
    email: "dev@relay.demo",
    role: "DEVELOPER",
    password: "Password123!",
  },
  {
    id: "rly_auditor",
    name: "Bagas Santoso",
    email: "auditor@relay.demo",
    role: "AUDITOR",
    password: "Password123!",
  },
];

export function canManageKeys(role: RelayRole): boolean {
  return role === "ADMIN" || role === "DEVELOPER";
}

interface TokenPayload {
  userId: string;
  exp: number;
}

function sign(payload: TokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verify(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(data)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as TokenPayload;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function createSessionCookie(user: RelayUser): Promise<void> {
  const token = sign({
    userId: user.id,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.RELAY_COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<RelayUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verify(token);
  if (!payload) return null;
  const found = DEMO_USERS.find((u) => u.id === payload.userId);
  if (!found) return null;
  return { id: found.id, name: found.name, email: found.email, role: found.role };
}
