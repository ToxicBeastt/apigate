import { NextResponse } from "next/server";
import { canManageKeys, getSessionUser } from "@/lib/auth";
import { revokeApiKey } from "@/lib/store";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageKeys(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const revoked = revokeApiKey(id);
  if (!revoked) {
    return NextResponse.json({ error: "API key not found." }, { status: 404 });
  }
  return NextResponse.json({ apiKey: revoked });
}
