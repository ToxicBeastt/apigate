import { NextResponse } from "next/server";
import { z } from "zod";
import { canManageKeys, getSessionUser } from "@/lib/auth";
import { createApiKey, listApiKeys } from "@/lib/store";

const createKeySchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  scopes: z.array(z.string().min(1)).default(["demo:read"]),
  rateLimitPerMin: z.coerce.number().int().min(1).max(1000).default(10),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ items: listApiKeys() });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageKeys(user.role)) {
    return NextResponse.json(
      { error: "Forbidden: Auditor role cannot create API keys." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createKeySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid key input." },
        { status: 400 }
      );
    }
    const result = createApiKey(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "PROJECT_NOT_FOUND") {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to create API key." }, { status: 500 });
  }
}
