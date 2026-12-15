import fs from "fs";
import path from "path";
import crypto from "crypto";
import type {
  ApiKeyRecord,
  ProjectRecord,
  PublicApiKey,
  RequestLogRecord,
} from "./types";
import {
  generateApiKeySecret,
  hashApiKey,
  verifyApiKeyHash,
} from "./crypto-keys.ts";

interface RelayDb {
  projects: ProjectRecord[];
  apiKeys: ApiKeyRecord[];
  requestLogs: RequestLogRecord[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "relay-db.json");
const MAX_LOGS_RETENTION = 200;

function buildSeedDb(): RelayDb {
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  const projects: ProjectRecord[] = [
    {
      id: "prj_core",
      name: "Core Payments Sandbox",
      ownerId: "rly_admin",
      createdAt: new Date(now - 72 * hour).toISOString(),
    },
    {
      id: "prj_analytics",
      name: "Analytics Ingestion",
      ownerId: "rly_dev",
      createdAt: new Date(now - 48 * hour).toISOString(),
    },
  ];

  const requestLogs: RequestLogRecord[] = [
    {
      id: "rlog_01",
      projectId: "prj_core",
      apiKeyId: null,
      requestId: "req_seed_001",
      method: "GET",
      route: "/api/v1/demo/ping",
      statusCode: 200,
      durationMs: 14,
      createdAt: new Date(now - 3 * hour).toISOString(),
    },
    {
      id: "rlog_02",
      projectId: "prj_core",
      apiKeyId: null,
      requestId: "req_seed_002",
      method: "GET",
      route: "/api/v1/demo/ping",
      statusCode: 429,
      durationMs: 4,
      createdAt: new Date(now - 1 * hour).toISOString(),
    },
  ];

  return { projects, apiKeys: [], requestLogs };
}

function readDb(): RelayDb {
  if (!fs.existsSync(DB_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const seed = buildSeedDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as RelayDb;
}

function writeDb(db: RelayDb): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

function toPublicKey(
  k: ApiKeyRecord,
  projectMap: Map<string, string>
): PublicApiKey {
  const { secretHash: _ignored, ...rest } = k;
  void _ignored;
  return {
    ...rest,
    projectName: projectMap.get(k.projectId) ?? "Unknown Project",
  };
}

export function listProjects(): ProjectRecord[] {
  return readDb().projects;
}

export function createProject(name: string, ownerId: string): ProjectRecord {
  const db = readDb();
  const created: ProjectRecord = {
    id: `prj_${crypto.randomBytes(4).toString("hex")}`,
    name: name.trim(),
    ownerId,
    createdAt: new Date().toISOString(),
  };
  db.projects.unshift(created);
  writeDb(db);
  return created;
}

export function listApiKeys(): PublicApiKey[] {
  const db = readDb();
  const pMap = new Map(db.projects.map((p) => [p.id, p.name]));
  return db.apiKeys.map((k) => toPublicKey(k, pMap));
}

export function createApiKey(input: {
  projectId: string;
  name: string;
  scopes: string[];
  rateLimitPerMin: number;
  expiresAt?: string | null;
}): { apiKey: PublicApiKey; plaintextSecret: string } {
  const db = readDb();
  const project = db.projects.find((p) => p.id === input.projectId);
  if (!project) throw new Error("PROJECT_NOT_FOUND");

  const { plaintext, keyPrefix, secretHash } = generateApiKeySecret();
  const record: ApiKeyRecord = {
    id: `key_${crypto.randomBytes(4).toString("hex")}`,
    projectId: project.id,
    name: input.name.trim(),
    keyPrefix,
    secretHash,
    scopes: input.scopes.length > 0 ? input.scopes : ["demo:read"],
    rateLimitPerMin: Math.min(Math.max(input.rateLimitPerMin, 1), 1000),
    status: "ACTIVE",
    lastUsedAt: null,
    expiresAt: input.expiresAt ?? null,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  };

  db.apiKeys.unshift(record);
  writeDb(db);

  const pMap = new Map(db.projects.map((p) => [p.id, p.name]));
  return {
    apiKey: toPublicKey(record, pMap),
    plaintextSecret: plaintext,
  };
}

export function revokeApiKey(id: string): PublicApiKey | null {
  const db = readDb();
  const idx = db.apiKeys.findIndex((k) => k.id === id);
  if (idx === -1) return null;
  const now = new Date().toISOString();
  db.apiKeys[idx] = {
    ...db.apiKeys[idx],
    status: "REVOKED",
    revokedAt: now,
  };
  writeDb(db);
  const pMap = new Map(db.projects.map((p) => [p.id, p.name]));
  return toPublicKey(db.apiKeys[idx], pMap);
}

export function verifyBearerApiKey(
  plaintext: string
):
  | { ok: true; key: ApiKeyRecord }
  | { ok: false; reason: "INVALID" | "REVOKED" | "EXPIRED" } {
  const db = readDb();
  const candidateHash = hashApiKey(plaintext);
  const found = db.apiKeys.find((k) => k.secretHash === candidateHash);
  if (!found || !verifyApiKeyHash(plaintext, found.secretHash)) {
    return { ok: false, reason: "INVALID" };
  }
  if (found.status === "REVOKED") {
    return { ok: false, reason: "REVOKED" };
  }
  if (found.expiresAt && Date.now() > new Date(found.expiresAt).getTime()) {
    return { ok: false, reason: "EXPIRED" };
  }

  // Update lastUsedAt
  const idx = db.apiKeys.findIndex((k) => k.id === found.id);
  if (idx !== -1) {
    db.apiKeys[idx] = { ...db.apiKeys[idx], lastUsedAt: new Date().toISOString() };
    writeDb(db);
  }
  return { ok: true, key: found };
}

export function appendRequestLog(
  log: Omit<RequestLogRecord, "id" | "createdAt">
): void {
  const db = readDb();
  db.requestLogs.unshift({
    ...log,
    id: `rlog_${crypto.randomBytes(4).toString("hex")}`,
    createdAt: new Date().toISOString(),
  });
  // Simple retention policy for demo
  db.requestLogs = db.requestLogs.slice(0, MAX_LOGS_RETENTION);
  writeDb(db);
}

export function listRequestLogs(limit = 50): RequestLogRecord[] {
  const db = readDb();
  const keyMap = new Map(db.apiKeys.map((k) => [k.id, k.keyPrefix]));
  return db.requestLogs.slice(0, limit).map((l) => ({
    ...l,
    apiKeyPrefix: l.apiKeyId ? keyMap.get(l.apiKeyId) ?? "deleted" : "anonymous",
  }));
}

export function getUsageSummary() {
  const db = readDb();
  const totalRequests = db.requestLogs.length;
  const successCount = db.requestLogs.filter(
    (l) => l.statusCode >= 200 && l.statusCode < 300
  ).length;
  const rateLimitedCount = db.requestLogs.filter(
    (l) => l.statusCode === 429
  ).length;
  const authErrorCount = db.requestLogs.filter(
    (l) => l.statusCode === 401 || l.statusCode === 403
  ).length;
  const avgDurationMs =
    totalRequests > 0
      ? Math.round(
          db.requestLogs.reduce((sum, l) => sum + l.durationMs, 0) / totalRequests
        )
      : 0;

  return {
    totalProjects: db.projects.length,
    activeKeys: db.apiKeys.filter((k) => k.status === "ACTIVE").length,
    revokedKeys: db.apiKeys.filter((k) => k.status === "REVOKED").length,
    totalRequests,
    successCount,
    rateLimitedCount,
    authErrorCount,
    avgDurationMs,
  };
}
