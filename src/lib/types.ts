export type RelayRole = "ADMIN" | "DEVELOPER" | "AUDITOR";
export type KeyStatus = "ACTIVE" | "REVOKED";

export interface RelayUser {
  id: string;
  name: string;
  email: string;
  role: RelayRole;
}

export interface ProjectRecord {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
}

export interface ApiKeyRecord {
  id: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  secretHash: string;
  scopes: string[];
  rateLimitPerMin: number;
  status: KeyStatus;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  revokedAt: string | null;
}

export type PublicApiKey = Omit<ApiKeyRecord, "secretHash"> & {
  projectName?: string;
};

export interface RequestLogRecord {
  id: string;
  projectId: string;
  apiKeyId: string | null;
  apiKeyPrefix?: string;
  requestId: string;
  method: string;
  route: string;
  statusCode: number;
  durationMs: number;
  createdAt: string;
}
