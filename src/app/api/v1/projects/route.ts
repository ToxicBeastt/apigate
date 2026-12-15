import { NextResponse } from "next/server";
import { z } from "zod";
import { canManageKeys, getSessionUser } from "@/lib/auth";
import { createProject, listProjects } from "@/lib/store";

const projectSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ items: listProjects() });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageKeys(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid project name." }, { status: 400 });
    }
    const project = createProject(parsed.data.name, user.id);
    return NextResponse.json({ project }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create project." }, { status: 500 });
  }
}
