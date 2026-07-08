import { verifyAdminRequest } from "@/lib/admin-auth";
import { listPendingLetters } from "@/lib/letters";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!(await verifyAdminRequest(request))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const letters = await listPendingLetters();
    return Response.json({ letters });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The moderation queue could not be loaded.";
    return Response.json({ error: message }, { status: 500 });
  }
}
