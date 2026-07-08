import { z } from "zod";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { moderateLetter } from "@/lib/letters";

export const runtime = "nodejs";

const bodySchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await verifyAdminRequest(request))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = bodySchema.safeParse(await request.json().catch(() => null));

  if (!body.success) {
    return Response.json({ error: "Choose approve or reject." }, { status: 400 });
  }

  try {
    const letter = await moderateLetter(id, body.data.status);

    if (!letter) {
      return Response.json({ error: "Letter was not found." }, { status: 404 });
    }

    return Response.json({ letter });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The letter could not be reviewed.";
    return Response.json({ error: message }, { status: 500 });
  }
}
