import { adminCookie, createAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    password?: string;
  } | null;

  const token = await createAdminSession(body?.password ?? "");

  if (!token) {
    return Response.json({ error: "Invalid password." }, { status: 401 });
  }

  return Response.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": adminCookie(token),
      },
    },
  );
}
