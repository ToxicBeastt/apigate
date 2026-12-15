import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listRequestLogs } from "@/lib/store";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ items: listRequestLogs(50) });
}
