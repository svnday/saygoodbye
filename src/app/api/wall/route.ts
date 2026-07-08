import { listPublicLetters } from "@/lib/letters";

export const runtime = "nodejs";

export async function GET() {
  try {
    const letters = await listPublicLetters();
    return Response.json({ letters });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "The wall could not be loaded.";
    return Response.json({ error: message }, { status: 500 });
  }
}
