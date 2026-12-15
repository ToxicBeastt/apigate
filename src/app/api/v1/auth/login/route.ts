import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionCookie, DEMO_USERS } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
    }
    const found = DEMO_USERS.find(
      (u) =>
        u.email.toLowerCase() === parsed.data.email.toLowerCase() &&
        u.password === parsed.data.password
    );
    if (!found) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const user = { id: found.id, name: found.name, email: found.email, role: found.role };
    await createSessionCookie(user);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
